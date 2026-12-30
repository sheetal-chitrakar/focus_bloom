#include <WiFi.h>
#include <HTTPClient.h>

const char* WIFI_NAME = "your-wifi-name";
const char* WIFI_PASS = "your-wifi-password";
const char* NTFY_URL = "https://ntfy.sh/your-topic-name";
const char* DB_URL = "https://YOUR-PROJECT.supabase.co/rest/v1/focus_sessions";
const char* DB_KEY = "sb_publishable_YOUR-KEY";


const int IR_TX = 4;
const int IR_RX = 5;

bool phoneWasHere = false;
int changeCount = 0;
unsigned long startTime = 0;
unsigned long focusSeconds = 0;

void sendAlert (unsigned long seconds){
  HTTPClient http;
  http.begin (NTFY_URL);
  http.addHeader ("Title", "Put your phone down!");
  http.addHeader ("Priority", "high");
  int result = http.POST("You focused for:" + String(seconds) + "seconds. Back to studying!");
  Serial.print ("Alert result: ");
  Serial.println(result);
  http.end();
}

void saveSession(unsigned long seconds){
  HTTPClient http;
  http.begin(DB_URL);
  http.addHeader("apikey", DB_KEY);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Prefer", "return=minimal");
  int result = http.POST("{\"focus_second\":"  + String(seconds) + "}");
  Serial.print("Save result: ");
  Serial.println(result);
  if (result >=  400) Serial.println(http.getString());
  http.end();
}
void setup() {
  Serial.begin(115200);
  delay(2000);

  pinMode(IR_RX, INPUT_PULLUP);

  // Generate 38 kHz PWM with 8-bit resolution
  ledcAttach(IR_TX, 38000, 8);
  ledcWrite(IR_TX, 0);

  // Connect to Wi-Fi
  WiFi.begin(WIFI_NAME, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("Wi-Fi connected");
}

void loop() {
  bool detected = false;

  // Send infrared burst
  ledcWrite(IR_TX, 5);

  unsigned long start = micros();

  // Check whether receiver detects the signal
  while (micros() - start < 600) {
    if (digitalRead(IR_RX) == LOW) {
      detected = true;
    }
  }

  // Stop infrared transmission
  ledcWrite(IR_TX, 0);

  if (detected) {
    Serial.println("IR DETECTED - Phone removed");
  } else {
    Serial.println("IR BLOCKED - Phone in place");
  }
  delay(100);

  bool phoneHere = !detected;

  if (phoneHere != phoneWasHere)changeCount++;
  else changeCount = 0;

  if (changeCount >= 10){
    changeCount = 0;
    phoneWasHere = phoneHere;

    if(phoneHere) {
      startTime = millis();
      Serial.println("Timer Started");
    }
    else{
      focusSeconds = (millis() - startTime) / 1000;
      Serial.print("Focused for second: ");
      Serial.println(focusSeconds);
      sendAlert(focusSeconds);
      saveSession(focusSeconds);
    }
  }
}