# HackZero Flutter App

A REST API-powered Flutter application generated with `hackzero`, synchronized with your TypeScript, Django, or Laravel backend.

## Running

```sh
flutter pub get
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:8000 --dart-define=BACKEND_STACK=django
```

## Testing

```sh
flutter analyze
flutter test
```

New Flutter projects start blank. Install the kits you need or sync them from a backend. Account workflows that use the backend’s web authentication open in the browser.
