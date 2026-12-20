import 'package:flutter/material.dart';

abstract final class BrandColors {
  static const coral = Color(0xFFFF7F50);
  static const coralHover = Color(0xFFFF9771);
  static const coralSoft = Color(0xFFFFE0D2);
  static const floral = Color(0xFFFFF8F3);
  static const surfaceLight = Color(0xFFEDE4DE);
  static const borderLight = Color(0xFFBFB2AA);
  static const jet = Color(0xFF343434);
  static const surfaceDark = Color(0xFF3E3E3E);
  static const borderDark = Color(0xFF504F4F);
}

ThemeData buildAppTheme() {
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: BrandColors.floral,
    colorScheme: const ColorScheme.light(
      primary: BrandColors.coral,
      onPrimary: BrandColors.jet,
      secondary: BrandColors.jet,
      onSecondary: BrandColors.floral,
      surface: BrandColors.floral,
      onSurface: BrandColors.jet,
      surfaceContainerHighest: BrandColors.surfaceLight,
      outline: BrandColors.borderLight,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: BrandColors.floral,
      foregroundColor: BrandColors.jet,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
    cardTheme: CardThemeData(
      color: Colors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: const BorderSide(color: BrandColors.borderLight),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: BrandColors.coral,
        foregroundColor: BrandColors.jet,
        shape: const StadiumBorder(),
        minimumSize: const Size(0, 44),
        textStyle: const TextStyle(fontWeight: FontWeight.w600),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: BrandColors.jet,
        side: const BorderSide(color: BrandColors.borderLight),
        shape: const StadiumBorder(),
        minimumSize: const Size(0, 44),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: BrandColors.floral,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: const BorderSide(color: BrandColors.borderLight),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: const BorderSide(color: BrandColors.borderLight),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: const BorderSide(color: BrandColors.coral, width: 2),
      ),
    ),
  );
}

ThemeData buildDarkAppTheme() {
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: BrandColors.jet,
    colorScheme: const ColorScheme.dark(
      primary: BrandColors.coral,
      onPrimary: BrandColors.jet,
      secondary: BrandColors.floral,
      onSecondary: BrandColors.jet,
      surface: BrandColors.jet,
      onSurface: BrandColors.floral,
      surfaceContainerHighest: BrandColors.surfaceDark,
      outline: BrandColors.borderDark,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: BrandColors.surfaceDark,
      foregroundColor: BrandColors.floral,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
    cardTheme: CardThemeData(
      color: BrandColors.surfaceDark,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
        side: const BorderSide(color: BrandColors.borderDark),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: BrandColors.coral,
        foregroundColor: BrandColors.jet,
        shape: const StadiumBorder(),
        minimumSize: const Size(0, 44),
        textStyle: const TextStyle(fontWeight: FontWeight.w600),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: BrandColors.jet,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: const BorderSide(color: BrandColors.borderDark),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: const BorderSide(color: BrandColors.borderDark),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: const BorderSide(color: BrandColors.coral, width: 2),
      ),
    ),
  );
}
