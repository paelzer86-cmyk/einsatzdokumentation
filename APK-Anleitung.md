# APK Erstellung - Anleitung

## Option 1: PWABuilder.com (Online - EINFACH)

1. **Öffnen Sie**: https://www.pwabuilder.com
2. **Geben Sie ein**: `http://localhost:8080` oder `http://Ihre-IP:8080`
3. **Klicken Sie**: "Start"
4. **Wählen Sie**: "Android" Tab
5. **Klicken Sie**: "Generate Package"
6. **Downloaden Sie**: Die APK-Datei

⚠️ **WICHTIG**: Der http-server muss laufen!
   - URL sollte funktionieren: http://localhost:8080
   - Falls nicht, IP-Adresse Ihres PCs verwenden

---

## Option 2: Capacitor (Offline - ERWEITERT)

### 1. Installieren
```bash
npm install -g @capacitor/cli
npm install @capacitor/core @capacitor/android
npx cap init "Feuerwehr Einsatzdoku" "de.sebastianchristmann.einsatzdoku"
```

### 2. Android hinzufügen
```bash
npx cap add android
npx cap sync
```

### 3. In Android Studio öffnen
```bash
npx cap open android
```

### 4. In Android Studio:
   - **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
   - APK finden in: `android/app/build/outputs/apk/`

---

## Für Produktion (Signierte APK)

1. **Upload auf Server**: 
   - Laden Sie Ihre App auf einen Webserver hoch (HTTPS erforderlich!)
   - Beispiel: Netlify, Vercel, oder eigener Server

2. **PWABuilder verwenden**:
   - Website-URL eingeben (z.B. https://Ihre-App.com)
   - APK generieren

3. **Alternative - APK Signieren**:
   ```bash
   keytool -genkey -v -keystore my-keystore.jks -alias my-key -keyalg RSA -keysize 2048 -validity 10000
   jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 -keystore my-keystore.jks app-release-unsigned.apk my-key
   zipalign -v 4 app-release-unsigned.apk app-release.apk
   ```

---

## Empfehlung

**Für schnell und einfach**: PWABuilder.com verwenden (Option 1)
**Für vollständige Kontrolle**: Capacitor verwenden (Option 2)

