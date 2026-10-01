import 'package:flutter/material.dart';

class AppTheme {
  AppTheme._();

  // Ice & Butter Palette (Day 20+) - Sophisticated dark theme with cool blues
  static const Color deepNavy = Color(0xFF364758);      // Deep navy/slate
  static const Color cleanWhite = Color(0xFFFFFFFF);    // Pure white
  static const Color softCobalt = Color(0xFF7DA7D9);    // Medium blue (primary)
  static const Color butterYellow = Color(0xFFFFF8DC);  // Warm cream accent
  static const Color iceBlue = Color(0xFFD4E4F7);       // Light blue variant

  // Legacy colors (kept for compatibility)
  static const Color primary = softCobalt;
  static const Color secondary = Color(0xFFFF7A45);     // Coral accent
  static const Color background = deepNavy;              // Dark background
  static const Color surface = cleanWhite;               // White cards
  static const Color error = Color(0xFFD64545);

  // Glassmorphic & semantic colors
  static const Color textOnDark = Color(0xFFE8EAED);    // Light text on dark
  static const Color textOnLight = Color(0xFF364758);   // Dark text on light
  static const Color textMuted = Color(0xFF8B95A5);     // Muted gray
  static const Color successGreen = Color(0xFF2E7D5B);  // Achievement color

  static ThemeData get light {
    return ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: softCobalt,
        primary: softCobalt,
        secondary: secondary,
        error: error,
        surface: surface,
        surfaceVariant: iceBlue,
        brightness: Brightness.dark,
      ),
      scaffoldBackgroundColor: deepNavy,
      appBarTheme: const AppBarTheme(
        backgroundColor: deepNavy,
        foregroundColor: cleanWhite,
        elevation: 0,
        centerTitle: true,
        titleTextStyle: TextStyle(
          color: cleanWhite,
          fontSize: 18,
          fontWeight: FontWeight.w600,
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: softCobalt,
          foregroundColor: cleanWhite,
          padding: const EdgeInsets.symmetric(vertical: 16),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: cleanWhite,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: iceBlue),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: iceBlue),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: softCobalt, width: 2),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        labelStyle: const TextStyle(color: textMuted),
      ),
      textTheme: const TextTheme(
        displayLarge: TextStyle(
          color: cleanWhite,
          fontSize: 32,
          fontWeight: FontWeight.w700,
        ),
        displayMedium: TextStyle(
          color: cleanWhite,
          fontSize: 24,
          fontWeight: FontWeight.w600,
        ),
        titleLarge: TextStyle(
          color: cleanWhite,
          fontSize: 20,
          fontWeight: FontWeight.w600,
        ),
        bodyLarge: TextStyle(
          color: textOnLight,
          fontSize: 16,
          fontWeight: FontWeight.w500,
        ),
        bodyMedium: TextStyle(
          color: textMuted,
          fontSize: 14,
          fontWeight: FontWeight.w400,
        ),
      ),
    );
  }
}
