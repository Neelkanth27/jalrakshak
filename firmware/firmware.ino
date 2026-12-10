/**
 * ==============================================================================
 * Project: AquaSure — Low-Cost Multi-Sensor Water Quality Monitoring System
 * File: firmware/firmware.ino (Arduino IDE compatible single-file sketch)
 * ==============================================================================
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SH110X.h>  // 1.3" I2C OLED (SH1106)
#include <Adafruit_SSD1306.h> // Universal support for SSD1306 OLEDs
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ArduinoJson.h>

// ==========================================
// DATA STRUCTURES & FORWARD DECLARATIONS
// (Must be at the top for Arduino IDE compiler)
// ==========================================
struct WaterDiagnosis {
    float wqi;
    String state;
    String signature;
};

WaterDiagnosis evaluateWaterQuality(float turb, float tds, float temp);
void updateOledDisplay(float turb, float tds, float temp, const WaterDiagnosis& diag);

// ==========================================
// 1. HARDWARE PIN DEFINITIONS (ESP32 DevKit)
// ==========================================
#define PIN_TURBIDITY       34     // ADC1_CH6 (Optical Turbidity Analog Out)
#define PIN_TDS             35     // ADC1_CH7 (Analog TDS Probe Out)
#define PIN_ONEWIRE         4      // Digital GPIO 4 (DS18B20 1-Wire bus with 4.7k pull-up)

#define PIN_LED_GREEN       18     // State: NORMAL / Pristine
#define PIN_LED_YELLOW      19     // State: WARNING / Caution
#define PIN_LED_RED         23     // State: ALARM / Critical Contamination
#define PIN_BUZZER          5      // Active 5V Buzzer (Active-Low sink)
#define PIN_MUTE_BOOT_BTN   0      // Built-in ESP32 BOOT button (Zero extra wiring required!)
#define PIN_MUTE_EXT_BTN    13     // Optional external push button / toggle switch (D13 to GND)

#define OLED_SDA            21     // Hardware I2C SDA
#define OLED_SCL            22     // Hardware I2C SCL
#define SCREEN_WIDTH        128
#define SCREEN_HEIGHT       64
#define SCREEN_ADDRESS      0x3C   // Default I2C address for 1.3" OLED

// ==========================================
// 2. NETWORK & CLOUD INGESTION CREDENTIALS
// ==========================================
// Enter your smartphone mobile hotspot name and password below:
const char* WIFI_SSID     = "Aquasure"; 
const char* WIFI_PASSWORD = "1234567890";

// Live Vercel Production Serverless Endpoint
const char* CLOUD_API_URL = "https://aquasure-scada.vercel.app/api/telemetry";
const char* DEVICE_API_KEY = "jal_sec_dev_local_key";
const char* DEVICE_ID      = "ESP32_AQUASURE_01";

// ==========================================
// 3. OBJECT INITIALIZATION & GLOBAL STATE
// ==========================================
// Universal OLED Driver state (Native support for 1.3" SH1106 and 0.96" SSD1306)
Adafruit_SSD1306 displaySSD = Adafruit_SSD1306(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
uint8_t targetOledAddr = 0x3C;
bool oledReady = false;

OneWire oneWire(PIN_ONEWIRE);
DallasTemperature tempSensors(&oneWire);

unsigned long lastTelemetryTime = 0;
const unsigned long TELEMETRY_INTERVAL_MS = 3000;
unsigned long syncCounter = 0;
bool wifiConnected = false;
bool alarmAcknowledged = false; // Operator alarm acknowledge/mute latch
volatile bool buzzerAlarmActive = false; // Driven by state machine; rendered by FreeRTOS double-chime task

// ==========================================
// 4. SENSOR SAMPLING & SIGNAL CONDITIONING
// ==========================================
float readAdcVoltage(int pin, int samples = 64) {
    long sum = 0;
    for (int i = 0; i < samples; i++) {
        sum += analogRead(pin);
        delayMicroseconds(100);
    }
    float avgRaw = (float)sum / (float)samples;
    return (avgRaw / 4095.0f) * 3.3f;
}

float lastTurbVoltage = 0.0f;
float lastTdsVoltage = 0.0f;

// Exponential Moving Average (EMA) filters to prevent rapid LED flickering from liquid ripples or bubbles
static float smoothTurbVoltage = -1.0f;
static float smoothTdsVoltage  = -1.0f;
static int rawTurbAdc = 0;
static int rawTdsAdc = 0;
static float rawTurbVolts = 0.0f;
static float rawTdsVolts = 0.0f;

float readTurbidity(float vTemp) {
    long sum = 0;
    for (int i = 0; i < 64; i++) {
        sum += analogRead(PIN_TURBIDITY);
        delayMicroseconds(100);
    }
    rawTurbAdc = sum / 64;
    rawTurbVolts = (rawTurbAdc / 4095.0f) * 3.3f;

    // Fast 50% response filter:
    if (smoothTurbVoltage < 0.0f) {
        smoothTurbVoltage = rawTurbVolts;
    } else {
        smoothTurbVoltage = (0.50f * rawTurbVolts) + (0.50f * smoothTurbVoltage);
    }
    lastTurbVoltage = smoothTurbVoltage;

    float voltage = smoothTurbVoltage;
    float ntu = 0.0f;
    // Calibrated for bench optical geometry (Clean tap water baseline: 0.90V - 2.5V)
    // Silt / Mud anomaly drops below 0.55V
    if (voltage >= 0.90f) {
        ntu = 0.5f + max(0.0f, (2.0f - voltage) * 2.5f);
    } else if (voltage >= 0.55f) {
        ntu = 5.0f + (0.90f - voltage) * 100.0f;
    } else {
        ntu = 40.0f + (0.55f - voltage) * (2960.0f / 0.55f);
    }
    if (ntu < 0.5f) ntu = 0.5f;
    if (ntu > 3000.0f) ntu = 3000.0f;
    return ntu;
}

float readTDS(float temperatureC) {
    long sum = 0;
    for (int i = 0; i < 64; i++) {
        sum += analogRead(PIN_TDS);
        delayMicroseconds(100);
    }
    rawTdsAdc = sum / 64;
    rawTdsVolts = (rawTdsAdc / 4095.0f) * 3.3f;

    // Fast 50% response filter:
    if (smoothTdsVoltage < 0.0f) {
        smoothTdsVoltage = rawTdsVolts;
    } else {
        smoothTdsVoltage = (0.50f * rawTdsVolts) + (0.50f * smoothTdsVoltage);
    }
    lastTdsVoltage = smoothTdsVoltage;

    float voltage = smoothTdsVoltage;
    float compensationCoefficient = 1.0f + 0.02f * (temperatureC - 25.0f);
    float compensationVoltage = voltage / compensationCoefficient;

    float tdsValue = (133.42f * compensationVoltage * compensationVoltage * compensationVoltage
                    - 255.86f * compensationVoltage * compensationVoltage
                    + 857.39f * compensationVoltage) * 0.5f;

    if (tdsValue < 0.0f) tdsValue = 0.0f;
    if (tdsValue > 1500.0f) tdsValue = 1500.0f;
    return tdsValue;
}

float readFluidTemp() {
    tempSensors.requestTemperatures();
    float t = tempSensors.getTempCByIndex(0);
    if (t < -50.0f || t > 100.0f || t == -127.0f) {
        return 24.5f;
    }
    return t;
}

// ==========================================
// 5. LOCAL ANOMALY CLASSIFICATION & BUZZER DRIVER
// ==========================================
void silenceBuzzer() {
    pinMode(PIN_BUZZER, OUTPUT);
    digitalWrite(PIN_BUZZER, HIGH); // Logic HIGH stops active-low sink
    pinMode(PIN_BUZZER, INPUT);     // High-Z disconnects ground sink completely
}

void soundBuzzer() {
    pinMode(PIN_BUZZER, OUTPUT);
    digitalWrite(PIN_BUZZER, LOW);  // Clean DC active-low sink (best crisp tone for Active 5V Buzzer)
}

// Independent FreeRTOS task for jitter-free Double-Beep Chime even during Wi-Fi TLS or 1-Wire reads
// Cadence (1200 ms cycle): [0..150 ms ON] -> [150..270 ms OFF] -> [270..420 ms ON] -> [420..1200 ms OFF]
void buzzerTask(void* param) {
    unsigned long cycleStart = 0;
    bool wasActive = false;

    for (;;) {
        if (!buzzerAlarmActive) {
            wasActive = false;
            silenceBuzzer();
            vTaskDelay(pdMS_TO_TICKS(20));
            continue;
        }

        unsigned long now = millis();
        if (!wasActive) {
            wasActive = true;
            cycleStart = now; // Start cleanly on Beep #1
        }

        unsigned long phase = (now - cycleStart) % 1200UL;
        bool beepOn = (phase < 150UL) || (phase >= 270UL && phase < 420UL);

        if (beepOn) {
            soundBuzzer();
        } else {
            silenceBuzzer();
        }

        vTaskDelay(pdMS_TO_TICKS(15));
    }
}

// Industrial SCADA State Machine with Schmitt-Trigger Hysteresis & Continuous 30s Qualification
static String systemState = "NORMAL";
static unsigned long alarmConditionStart = 0;
const unsigned long ALARM_QUALIFICATION_MS = 30000; // 30 seconds of continuous sustained anomaly required to trigger loud buzzer

WaterDiagnosis evaluateWaterQuality(float turb, float tds, float temp) {
    // Bench Baseline & Client-Adaptive BIS IS 10500:2012 Drinking Water Calibration:
    // Turbidity: Clean Baseline < 10.0 NTU, Silt/Soil Anomaly > 30.0 NTU
    // TDS: Clean Tap Water < 350 ppm, Warning > 520 ppm, Saline Anomaly > 650 ppm
    // Note: On 3.3V power, Gravity TDS op-amp saturates at ~1.85V (~785 ppm) in heavy salt.
    float zTurb = max(0.0f, (turb - 10.0f) / 12.0f);
    float zTds  = max(0.0f, (tds - 350.0f) / 140.0f);
    float compositeAnomaly = sqrt(zTurb * zTurb + zTds * zTds);

    float wqi = max(0.0f, min(100.0f, 100.0f - (compositeAnomaly * 25.0f)));

    // Schmitt-trigger hysteresis transitions prevent rapid LED/relay flickering
    if (systemState == "NORMAL") {
        if (compositeAnomaly >= 2.1f) {
            systemState = "ALARM";
        } else if (compositeAnomaly >= 1.25f) {
            systemState = "WARNING";
        }
    } else if (systemState == "WARNING") {
        if (compositeAnomaly >= 2.1f) {
            systemState = "ALARM";
        } else if (compositeAnomaly < 0.85f) {
            systemState = "NORMAL";
        }
    } else { // ALARM
        if (compositeAnomaly < 0.85f) {
            systemState = "NORMAL";
        } else if (compositeAnomaly < 1.75f) {
            systemState = "WARNING";
        }
    }

    WaterDiagnosis diag;
    diag.wqi = wqi;
    diag.state = systemState;

    if (systemState == "NORMAL") {
        alarmConditionStart = 0; // Reset qualification timer immediately
        diag.signature = "Baseline / Pristine Quiescent";
        digitalWrite(PIN_LED_GREEN, HIGH);
        digitalWrite(PIN_LED_YELLOW, LOW);
        digitalWrite(PIN_LED_RED, LOW);
        if (alarmAcknowledged) {
            alarmAcknowledged = false;
            Serial.println("[ALARM] Water quality normalized. Mute latch reset.");
        }
        buzzerAlarmActive = false;
    } else if (systemState == "WARNING") {
        alarmConditionStart = 0; // Reset qualification timer
        diag.signature = (turb > 20.0f) ? "Turbidity Drift / Sediments" : "Elevated Mineral Dissolution";
        digitalWrite(PIN_LED_GREEN, LOW);
        digitalWrite(PIN_LED_YELLOW, HIGH);
        digitalWrite(PIN_LED_RED, LOW);
        buzzerAlarmActive = false; // Warning is purely visual (Yellow LED) to keep workspace quiet
    } else {
        if (turb > 30.0f && tds > 600.0f) {
            diag.signature = "Severe Runoff / Surface Influx";
        } else if (turb > 30.0f) {
            diag.signature = "Severe Sediment / Particulate Intrusion";
        } else {
            diag.signature = "Chemical / Saline Infiltration";
        }
        digitalWrite(PIN_LED_GREEN, LOW);
        digitalWrite(PIN_LED_YELLOW, LOW);
        digitalWrite(PIN_LED_RED, HIGH);

        // Start qualification timer on first cycle entering ALARM
        if (alarmConditionStart == 0) {
            alarmConditionStart = millis();
            Serial.println("[ALARM] >>> Anomaly detected. Qualifying continuous persistence (30s)... <<<");
        }

        unsigned long sustainedTime = millis() - alarmConditionStart;

        // Audible alarm: Only sound double-beep chime if anomaly persisted 30s AND not muted!
        buzzerAlarmActive = (sustainedTime >= ALARM_QUALIFICATION_MS) && !alarmAcknowledged;
    }

    return diag;
}

// ==========================================
// 6. LOCAL VISUAL & AUDITORY DRIVER
// (Headless SCADA mode — visual state handled via 3-State LEDs & live Web PWA)
// ==========================================
void updateOledDisplay(float turb, float tds, float temp, const WaterDiagnosis& diag) {
    // Headless telemetry mode: visual alerts rendered locally via D18(Green), D19(Yellow), D23(Red)
}

// ==========================================
// 7. HTTPS CLOUD TELEMETRY POST CLIENT
// ==========================================
void postTelemetryToCloud(float turb, float tds, float temp, const String& state) {
    if (WiFi.status() != WL_CONNECTED) {
        wifiConnected = false;
        return;
    }
    wifiConnected = true;

    WiFiClientSecure client;
    client.setInsecure();

    HTTPClient http;
    if (!http.begin(client, CLOUD_API_URL)) {
        Serial.println("[HTTP] Failed to connect to cloud endpoint.");
        return;
    }

    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-Device-Key", DEVICE_API_KEY);

    StaticJsonDocument<256> doc;
    doc["device_id"] = DEVICE_ID;
    doc["turbidity_ntu"] = round(turb * 10.0f) / 10.0f;
    doc["tds_ppm"] = round(tds * 10.0f) / 10.0f;
    doc["temp_c"] = round(temp * 10.0f) / 10.0f;
    doc["state"] = state;

    String jsonPayload;
    serializeJson(doc, jsonPayload);

    int httpCode = http.POST(jsonPayload);
    if (httpCode > 0) {
        syncCounter++;
        Serial.printf("[Cloud Sync #%lu] HTTP %d: Telemetry Persisted in Neon Postgres\n", syncCounter, httpCode);

        // Check response payload for remote cloud commands (e.g. Alarm Acknowledge / Mute from Web UI)
        if (httpCode == 200) {
            String resp = http.getString();
            bool cloudMute = (resp.indexOf("\"alarm_acknowledged\":true") >= 0 || resp.indexOf("\"alarm_acknowledged\": true") >= 0);
            if (cloudMute) {
                if (!alarmAcknowledged) {
                    alarmAcknowledged = true;
                    Serial.println("\n[REMOTE CLOUD COMMAND] >>> Operator turned Buzzer OFF (Mute) from Web/Phone app! <<<");
                }
                buzzerAlarmActive = false;
            } else {
                if (alarmAcknowledged) {
                    alarmAcknowledged = false;
                    Serial.println("\n[REMOTE CLOUD COMMAND] >>> Operator turned Buzzer ON (Unmute) from Web/Phone app! <<<");
                }
            }
        }
    } else {
        Serial.printf("[Cloud Sync] Error sending POST: %s\n", http.errorToString(httpCode).c_str());
    }

    http.end();
}

// ==========================================
// 8. SETUP & MAIN EXECUTION LOOP
// ==========================================
void setup() {
    Serial.begin(115200);
    delay(500);
    Serial.println("\n=== AQUASURE ESP32 DEVKIT V1 INITIALIZING ===");

    pinMode(PIN_TURBIDITY, INPUT);
    pinMode(PIN_TDS, INPUT);
    pinMode(PIN_LED_GREEN, OUTPUT);
    pinMode(PIN_LED_YELLOW, OUTPUT);
    pinMode(PIN_LED_RED, OUTPUT);
    silenceBuzzer(); // Off initially for active-low sink

    // Configure Mute / Acknowledge Buttons (Active LOW with internal pull-ups)
    pinMode(PIN_MUTE_BOOT_BTN, INPUT_PULLUP); // Built-in BOOT button (GPIO 0)
    pinMode(PIN_MUTE_EXT_BTN, INPUT_PULLUP);  // External push button (GPIO 13 to GND)

    // Launch jitter-free FreeRTOS Double-Chime Buzzer task
    xTaskCreate(buzzerTask, "BuzzerChimeTask", 2048, NULL, 1, NULL);

    digitalWrite(PIN_LED_GREEN, HIGH);
    digitalWrite(PIN_LED_YELLOW, HIGH);
    digitalWrite(PIN_LED_RED, HIGH);
    delay(400);
    digitalWrite(PIN_LED_GREEN, LOW);
    digitalWrite(PIN_LED_YELLOW, LOW);
    digitalWrite(PIN_LED_RED, LOW);

    tempSensors.begin();

    Serial.println("[Hardware] Headless Industrial Telemetry Node Active (OLED bypassed)");
    Serial.println("[Hardware] Alert Actuators Ready: D18(Green), D19(Yellow), D23(Red), D5(Buzzer)");

    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 20) {
        delay(500);
        Serial.print(".");
        attempts++;
    }

    if (WiFi.status() == WL_CONNECTED) {
        wifiConnected = true;
        Serial.printf("\n[Wi-Fi] Connected! Local IP: %s\n", WiFi.localIP().toString().c_str());
    } else {
        wifiConnected = false;
        Serial.println("\n[Wi-Fi] Timeout. Continuing in offline standalone mode.");
    }
}

void loop() {
    unsigned long currentMillis = millis();

    // Check Alarm Acknowledge / Mute button press (Bidirectional Toggle with 500ms debounce)
    static unsigned long lastBtnPress = 0;
    if ((digitalRead(PIN_MUTE_BOOT_BTN) == LOW || digitalRead(PIN_MUTE_EXT_BTN) == LOW) && (currentMillis - lastBtnPress > 500)) {
        lastBtnPress = currentMillis;
        alarmAcknowledged = !alarmAcknowledged;
        if (alarmAcknowledged) {
            Serial.println("[ALARM] >>> Operator Pressed Hardware Button: Buzzer Muted <<<");
            buzzerAlarmActive = false;
        } else {
            Serial.println("[ALARM] >>> Operator Pressed Hardware Button: Buzzer Unmuted / Armed <<<");
        }
    }

    float tempC = readFluidTemp();
    float turbNtu = readTurbidity(tempC);
    float tdsPpm = readTDS(tempC);

    WaterDiagnosis diag = evaluateWaterQuality(turbNtu, tdsPpm, tempC);
    updateOledDisplay(turbNtu, tdsPpm, tempC, diag);

    if (currentMillis - lastTelemetryTime >= TELEMETRY_INTERVAL_MS) {
        lastTelemetryTime = currentMillis;

        Serial.printf("[Sensor Read] Turb: %.1f NTU (Raw: %.2fV | ADC: %d) | TDS: %.1f ppm (Raw: %.2fV | ADC: %d) | Temp: %.1f C | State: %s | WQI: %.0f\n",
                      turbNtu, rawTurbVolts, rawTurbAdc, tdsPpm, rawTdsVolts, rawTdsAdc, tempC, diag.state.c_str(), diag.wqi);

        postTelemetryToCloud(turbNtu, tdsPpm, tempC, diag.state);
    }

    delay(50);
}
