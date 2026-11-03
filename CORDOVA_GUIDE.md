# دليل بناء وتغليف تطبيق لَقَطْه عبر Apache Cordova (APK / IPA)

تم تجهيز التطبيق ليعمل 100% أوفلاين كـ Native Mobile App على أندرويد و iOS باستخدام Apache Cordova.

---

## 1. بناء ملفات الويب
```bash
# 1. تثبيت الحزم والبناء
npm install
npm run build
```
سيتم توليد ملفات الإخراج المجمعة والنسبية داخل مجلد `dist/`.

---

## 2. إنشاء وتهيئة مشروع كوردوفا (Cordova Setup)
```bash
# تثبيت كوردوفا عالمياً (إذا لم يكن مثبتاً)
npm install -g cordova

# إنشاء مشروع كوردوفا جديد
cordova create lagoh-mobile com.lagoh.app "لَقَطْه"

# الانتقال للمجلد
cd lagoh-mobile

# استبدال مجلد www بمحتويات dist
rm -rf www/*
cp -r ../dist/* www/

# نسخ ملف config.xml
cp ../config.xml ./config.xml
```

---

## 3. تثبيت الإضافات الرسمية (Cordova Plugins)
```bash
# إضافة البصمة الحيوية (Fingerprint / Biometrics / Face ID)
cordova plugin add cordova-plugin-fingerprint-aio

# شريط الحالة والشاشة
cordova plugin add cordova-plugin-statusbar
cordova plugin add cordova-plugin-splashscreen

# المشاركة والتصدير المحلي للنسخ الاحتياطية
cordova plugin add cordova-plugin-x-socialsharing
cordova plugin add cordova-plugin-file
```

---

## 4. إضافة منصة أندرويد وبناء الـ APK
```bash
# إضافة منصة أندرويد
cordova platform add android

# تجربة التطبيق على المحاكي أو الجهاز المتصل
cordova run android

# بناء نسخة الإنتاج النهائية (Release APK)
cordova build android --release
```

---

## 5. مزايا التوافق المطبقة في الكود:
1. **مسارات نسبية كاملة (`base: './'`)**: تضمن تحميل الـ JS والـ CSS والأيقونات والخطوط بدون مشاكل `file:///android_asset/www/`.
2. **نظام بصمة مزدوج (Dual-Mode Biometrics)**: يدعم إضافة `cordova-plugin-fingerprint-aio` الأصلية مع الرجوع لـ WebAuthn على المتصفحات.
3. **تشفير محلي خالص (100% Offline Cryptography)**: يعتمد على Web Crypto API القياسي (`AES-GCM` + `PBKDF2`) المدمج في Android WebView.
4. **تصدير ومشاركة النسخ الاحتياطية أوفلاين**: عبر نافذة المشاركة الأصلية أو التنزيل المحلي.
5. **خطوط محلية مدمجة**: حزمة `@fontsource/ibm-plex-sans-arabic` لضمان ظهور الخطوط العربية حتى في وضع الطيران الكامل.
