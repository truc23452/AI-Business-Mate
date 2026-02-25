# Hướng dẫn tạo APK Android (Release)

## Chuẩn bị
- Node.js, npm
- Expo CLI & EAS CLI: `npm i -g eas-cli`
- Android SDK (nếu build local bằng Android Studio/Gradle)
- Tài khoản EAS (đề xuất để tạo APK nhanh, không cần Android SDK)

## Kiểm tra mã nguồn
- Lint: `npm run lint`
- Unit/Integration tests: `npm test`

## Phương án A: EAS Build (khuyến nghị)
### 1) Cấu hình
- Kiểm tra `eas.json` đã có profile `preview` (APK) và `production`.
- Cập nhật `app.json` nếu cần thêm quyền Android/metadata.

### 2) Build APK
- Đăng nhập: `eas login`
- Android APK preview: `npx eas build --platform android --profile preview`
- Android production (AAB): `npx eas build --platform android --profile production`
- EAS sẽ quản lý keystore tự động (có thể cung cấp keystore riêng nếu muốn).

### 3) Tải và kiểm tra APK
- EAS trả về link artifact (APK).
- Cài đặt: `adb install app-preview.apk` hoặc gửi file sang thiết bị.
- Kiểm tra mở app, quyền (location, notifications), luồng chính.

## Phương án B: Build local bằng Android Studio/Gradle
### 1) Tạo native project
- `expo run:android` (tạo thư mục `android/`)

### 2) Ký ứng dụng (Release)
- Tạo keystore:
  `keytool -genkey -v -keystore my-release-key.keystore -alias myapp -keyalg RSA -keysize 2048 -validity 10000`
- Đặt file vào `android/app/`.
- Cập nhật `android/app/build.gradle`:
  ```
  android {
    defaultConfig { ... }
    buildTypes {
      release {
        signingConfig signingConfigs.release
        minifyEnabled true
        shrinkResources true
        proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
      }
    }
  }
  signingConfigs {
    release {
      storeFile file('my-release-key.keystore')
      storePassword '***'
      keyAlias 'myapp'
      keyPassword '***'
    }
  }
  ```
### 3) Build APK
- Android Studio: chọn `Build > Generate Signed Bundle/APK` → `APK` → cấu hình release.
- Command line: `cd android && ./gradlew assembleRelease`
- APK nằm trong `android/app/build/outputs/apk/release/`.

### 4) Kiểm tra APK
- Cài: `adb install app-release.apk`
- Kiểm tra mở app, quyền, cảnh báo vị trí, báo cáo ngày, tải CSV.

## Ghi chú tối ưu/R8
- `minifyEnabled true` và `shrinkResources true` kích hoạt R8/ProGuard.
- Thêm rule cần thiết vào `proguard-rules.pro` nếu lib bị strip quá mức.

## Xác minh
- Cài đặt/tháo app nhiều lần.
- Kiểm tra crash logcat khi bật cảnh báo, báo cáo, tải tệp.
- Cross-device: thử trên Android 9/10/11+ và thiết bị có chế độ tiết kiệm pin.
