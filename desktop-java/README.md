# NyemilkuyAh Desktop (Java)

Aplikasi desktop berbasis Java (Swing) untuk menjalankan project NyemilkuyAh secara lokal.

## Isi
- `src/com/nyemilkuyah/desktop/NyemilkuyAhDesktop.java` — source code Java
- `dist/NyemilkuyAhDesktop.jar` — hasil compile (runnable JAR)
- `dist/NyemilkuyAhDesktop.app` — hasil bundling macOS app (jpackage)

## Fungsi
- Start/stop MongoDB + backend FastAPI + frontend React dari project ini
- Buka aplikasi di browser (`http://localhost:3000`)
- Menampilkan log proses

## Menjalankan
### Opsi 1: App bundle (macOS)
Buka:
```bash
open /Users/macbookpro/Downloads/E-Commerce/nyemilkuyah/desktop-java/dist/NyemilkuyAhDesktop.app
```

### Opsi 2: JAR
```bash
cd /Users/macbookpro/Downloads/E-Commerce/nyemilkuyah
java -jar desktop-java/dist/NyemilkuyAhDesktop.jar
```

Jika dijalankan dari folder lain, beri path project:
```bash
java -jar /Users/macbookpro/Downloads/E-Commerce/nyemilkuyah/desktop-java/dist/NyemilkuyAhDesktop.jar /Users/macbookpro/Downloads/E-Commerce/nyemilkuyah
```

## Compile ulang
```bash
cd /Users/macbookpro/Downloads/E-Commerce/nyemilkuyah/desktop-java
mkdir -p build/classes dist
javac -d build/classes -encoding UTF-8 src/com/nyemilkuyah/desktop/NyemilkuyAhDesktop.java
cat > build/manifest.mf << 'MF'
Manifest-Version: 1.0
Main-Class: com.nyemilkuyah.desktop.NyemilkuyAhDesktop
Created-By: javac (JDK 25)

MF
jar --create --file dist/NyemilkuyAhDesktop.jar --manifest build/manifest.mf -C build/classes .
```

## Bundle ulang (macOS, butuh JDK dengan jpackage)
```bash
cd /Users/macbookpro/Downloads/E-Commerce/nyemilkuyah/desktop-java
rm -rf dist/NyemilkuyAhDesktop.app dist/jpackage-input
mkdir -p dist/jpackage-input
cp dist/NyemilkuyAhDesktop.jar dist/jpackage-input/
jpackage --type app-image --name NyemilkuyAhDesktop \
  --input dist/jpackage-input --main-jar NyemilkuyAhDesktop.jar \
  --main-class com.nyemilkuyah.desktop.NyemilkuyAhDesktop \
  --dest dist --app-version 1.0.0 --vendor NyemilkuyAh \
  --java-options "-Dfile.encoding=UTF-8"
```

## Catatan
- Aplikasi ini adalah **launcher desktop Java** untuk project NyemilkuyAh yang ada (backend FastAPI + frontend React + MongoDB). Bukan penulisan ulang seluruh fitur ke Java.
- Butuh dependensi project yang sudah ada: `backend/.venv`, `frontend/node_modules`, dan MongoDB (`.tools/mongodb/bin/mongod` atau MongoDB terpasang).
- Port yang dipakai: `27017` (MongoDB), `8000` (backend), `3000` (frontend).
