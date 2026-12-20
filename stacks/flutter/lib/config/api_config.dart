/// Runtime configuration for the HackZero REST API client.
///
/// Override at build/run time with:
/// `flutter run --dart-define=API_BASE_URL=http://127.0.0.1:8000 --dart-define=BACKEND_STACK=django`
class ApiConfig {
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://127.0.0.1:8000',
  );

  static const String backendStack = String.fromEnvironment(
    'BACKEND_STACK',
    defaultValue: 'django',
  );
}
