package com.wojo.music.theme

import androidx.compose.ui.graphics.Color

/** A single wallpaper blob (soft radial gradient) painted behind the UI. */
data class WallBlob(
    val color: Color,
    val cx: Float,
    val cy: Float,
    val radius: Float
)

/**
 * A complete theme: surfaces, accent, text, logo colours, the three accent
 * "dots" shown in the picker, and the wallpaper blobs used for the backdrop.
 *
 * Mirrors the web palettes in `client/src/index.css` (Midnight Aero default) so
 * the Android app and the web client look the same. `bg2` (the panel glass) is
 * deliberately semi-transparent so the wallpaper shows through.
 */
data class WojoPalette(
    val id: String,
    val label: String,
    val isDark: Boolean,

    // Surfaces
    val bg: Color,
    val bg2: Color,
    val bg3: Color,
    val border: Color,

    // Accent
    val accent: Color,
    val accentStrong: Color,
    val accentDim: Color,
    val accentInk: Color,

    // Text
    val textPrimary: Color,
    val textSecondary: Color,
    val textMuted: Color,

    // Status
    val danger: Color,
    val success: Color,

    // Extra accents used by a few screens (artwork tile, role badges, backdrop)
    val brown: Color,
    val gold: Color,
    val burgundy: Color,
    val cream: Color,

    // Cat logo (strong gold accent reads on every theme)
    val logoBg: Color,
    val logoFur: Color,
    val logoAccent: Color,
    val logoBand: Color,
    val logoInk: Color,

    // Picker swatch: three accent dots
    val dots: List<Color>,

    // Wallpaper
    val wallpaper: List<WallBlob>
)

object WojoThemes {

    val MidnightAero = WojoPalette(
        id = "midnight-aero",
        label = "Midnight Aero",
        isDark = true,
        bg = Color(0xFF101116),
        bg2 = Color(0x8C181922),
        bg3 = Color(0xFF24252F),
        border = Color(0x29FFFFFF),
        accent = Color(0xFFB8A5E8),
        accentStrong = Color(0xFFD0C2F5),
        accentDim = Color(0xFF9B86D8),
        accentInk = Color(0xFF1A1526),
        textPrimary = Color(0xFFF5F4F8),
        textSecondary = Color(0xFFAAA9B5),
        textMuted = Color(0xFF76757F),
        danger = Color(0xFFE59A9A),
        success = Color(0xFF9CC6A8),
        brown = Color(0xFF6B58A6),
        gold = Color(0xFFF0B357),
        burgundy = Color(0xFF7E5FB4),
        cream = Color(0xFFF5F4F8),
        logoBg = Color(0xFF14141C),
        logoFur = Color(0xFFF5F4F8),
        logoAccent = Color(0xFFF0B357),
        logoBand = Color(0xFFD89A45),
        logoInk = Color(0xFF1B1410),
        dots = listOf(Color(0xFF6E5CC8), Color(0xFF8F7CE0), Color(0xFF3E63C8)),
        wallpaper = listOf(
            WallBlob(Color(0x8C967AD6), 0.14f, 0.08f, 0.62f),
            WallBlob(Color(0x6B608AD6), 0.88f, 0.12f, 0.58f),
            WallBlob(Color(0x577860BE), 0.78f, 0.92f, 0.62f),
            WallBlob(Color(0x4D4660AA), 0.08f, 0.92f, 0.64f),
        )
    )

    val Mocha = WojoPalette(
        id = "mocha",
        label = "Mocha",
        isDark = true,
        bg = Color(0xFF17120D),
        bg2 = Color(0x8C211A12),
        bg3 = Color(0xFF332719),
        border = Color(0x2EFFE2BE),
        accent = Color(0xFFE0B584),
        accentStrong = Color(0xFFF0CFA6),
        accentDim = Color(0xFFC08A55),
        accentInk = Color(0xFF241505),
        textPrimary = Color(0xFFF8F1E7),
        textSecondary = Color(0xFFC9BBA8),
        textMuted = Color(0xFF93836F),
        danger = Color(0xFFE0917A),
        success = Color(0xFFA8BE7C),
        brown = Color(0xFF8B5E3C),
        gold = Color(0xFFE0B584),
        burgundy = Color(0xFF9A5B48),
        cream = Color(0xFFF8F1E7),
        logoBg = Color(0xFF1D130A),
        logoFur = Color(0xFFF8F1E7),
        logoAccent = Color(0xFFF0B357),
        logoBand = Color(0xFFD89A45),
        logoInk = Color(0xFF241505),
        dots = listOf(Color(0xFF8B5E3C), Color(0xFFD4A373), Color(0xFFF5E3C8)),
        wallpaper = listOf(
            WallBlob(Color(0x80E0A860), 0.60f, 0.30f, 0.60f),
            WallBlob(Color(0x668B5E3C), 0.20f, 0.16f, 0.62f),
            WallBlob(Color(0x4D6B4A2A), 0.82f, 0.88f, 0.64f),
        )
    )

    val Aurora = WojoPalette(
        id = "aurora",
        label = "Aurora",
        isDark = true,
        bg = Color(0xFF08131A),
        bg2 = Color(0x8C0C1C24),
        bg3 = Color(0xFF14303A),
        border = Color(0x29BEF0EC),
        accent = Color(0xFF7FD3CE),
        accentStrong = Color(0xFFA5E7E2),
        accentDim = Color(0xFF63B7B2),
        accentInk = Color(0xFF06201F),
        textPrimary = Color(0xFFECF7F6),
        textSecondary = Color(0xFF9EC3C2),
        textMuted = Color(0xFF6C8C8C),
        danger = Color(0xFFE79CA6),
        success = Color(0xFF8FD8AE),
        brown = Color(0xFF2E7C74),
        gold = Color(0xFFE0B584),
        burgundy = Color(0xFFB05CA0),
        cream = Color(0xFFECF7F6),
        logoBg = Color(0xFF0A1A20),
        logoFur = Color(0xFFECF7F6),
        logoAccent = Color(0xFFF0B357),
        logoBand = Color(0xFF4FB3A6),
        logoInk = Color(0xFF06201F),
        dots = listOf(Color(0xFF5FE0D0), Color(0xFF57C9D6), Color(0xFFC46FB8)),
        wallpaper = listOf(
            WallBlob(Color(0x7560D6CA), 0.18f, 0.10f, 0.60f),
            WallBlob(Color(0x57C45CB0), 0.84f, 0.08f, 0.58f),
            WallBlob(Color(0x66285CAA), 0.82f, 0.92f, 0.62f),
            WallBlob(Color(0x521E7882), 0.10f, 0.92f, 0.64f),
        )
    )

    val Ocean = WojoPalette(
        id = "tide",
        label = "Ocean",
        isDark = true,
        bg = Color(0xFF050C16),
        bg2 = Color(0x8C08121F),
        bg3 = Color(0xFF102234),
        border = Color(0x29C8E0FF),
        accent = Color(0xFF8FD3E8),
        accentStrong = Color(0xFFB5E6F5),
        accentDim = Color(0xFF63B4D0),
        accentInk = Color(0xFF062130),
        textPrimary = Color(0xFFEDF3FB),
        textSecondary = Color(0xFFA5B6CC),
        textMuted = Color(0xFF71839A),
        danger = Color(0xFFE09CA6),
        success = Color(0xFF8FC0C8),
        brown = Color(0xFF2E5C86),
        gold = Color(0xFFD9C08A),
        burgundy = Color(0xFF5A6FB0),
        cream = Color(0xFFEDF3FB),
        logoBg = Color(0xFF061020),
        logoFur = Color(0xFFEDF3FB),
        logoAccent = Color(0xFFF0B357),
        logoBand = Color(0xFF63B4D0),
        logoInk = Color(0xFF062130),
        dots = listOf(Color(0xFF38A8D8), Color(0xFF63C6E8), Color(0xFFA6E1F0)),
        wallpaper = listOf(
            WallBlob(Color(0x7096C8EC), 0.74f, 0.16f, 0.60f),
            WallBlob(Color(0x573C689C), 0.20f, 0.30f, 0.62f),
            WallBlob(Color(0x8C18345C), 0.60f, 0.96f, 0.66f),
        )
    )

    val Ember = WojoPalette(
        id = "ember",
        label = "Ember",
        isDark = true,
        bg = Color(0xFF17100A),
        bg2 = Color(0x8C201509),
        bg3 = Color(0xFF33220F),
        border = Color(0x29FFE2BE),
        accent = Color(0xFFE6A85C),
        accentStrong = Color(0xFFF2C289),
        accentDim = Color(0xFFC98A3C),
        accentInk = Color(0xFF241505),
        textPrimary = Color(0xFFF8F1E6),
        textSecondary = Color(0xFFC9B49A),
        textMuted = Color(0xFF93806A),
        danger = Color(0xFFE08C7A),
        success = Color(0xFFA8BE7C),
        brown = Color(0xFF8A5A2C),
        gold = Color(0xFFF0B357),
        burgundy = Color(0xFFB0603C),
        cream = Color(0xFFF8F1E6),
        logoBg = Color(0xFF1D130A),
        logoFur = Color(0xFFF8F1E6),
        logoAccent = Color(0xFFF5B85F),
        logoBand = Color(0xFFC98A3C),
        logoInk = Color(0xFF241505),
        dots = listOf(Color(0xFFCE762C), Color(0xFFE6A85C), Color(0xFFF5CE8F)),
        wallpaper = listOf(
            WallBlob(Color(0x80F0AC5C), 0.46f, 0.70f, 0.62f),
            WallBlob(Color(0x66CE762C), 0.84f, 0.26f, 0.58f),
            WallBlob(Color(0x57A05C28), 0.14f, 0.20f, 0.62f),
        )
    )

    val Sunset = WojoPalette(
        id = "sunset",
        label = "Sunset",
        isDark = true,
        bg = Color(0xFF1A0F0A),
        bg2 = Color(0x8C24140C),
        bg3 = Color(0xFF38200F),
        border = Color(0x2EFFD6B4),
        accent = Color(0xFFF0915E),
        accentStrong = Color(0xFFF7B486),
        accentDim = Color(0xFFD2703F),
        accentInk = Color(0xFF2A1108),
        textPrimary = Color(0xFFFBF0E6),
        textSecondary = Color(0xFFD6B49C),
        textMuted = Color(0xFF9C8069),
        danger = Color(0xFFE8705A),
        success = Color(0xFFC0BE6E),
        brown = Color(0xFFC2542E),
        gold = Color(0xFFF5C15C),
        burgundy = Color(0xFFC0492F),
        cream = Color(0xFFFBF0E6),
        logoBg = Color(0xFF1D120A),
        logoFur = Color(0xFFFBF0E6),
        logoAccent = Color(0xFFF0B357),
        logoBand = Color(0xFFD2703F),
        logoInk = Color(0xFF2A1108),
        dots = listOf(Color(0xFFE8663F), Color(0xFFF2914E), Color(0xFFF5C15C)),
        wallpaper = listOf(
            WallBlob(Color(0x8CF2914E), 0.50f, 0.66f, 0.60f),
            WallBlob(Color(0x80E2663F), 0.30f, 0.30f, 0.62f),
            WallBlob(Color(0x6B9C3A52), 0.84f, 0.14f, 0.58f),
            WallBlob(Color(0x8C1A0F12), 0.60f, 0.98f, 0.66f),
        )
    )

    val Purple = WojoPalette(
        id = "dusk",
        label = "Purple",
        isDark = true,
        bg = Color(0xFF150F24),
        bg2 = Color(0x8C1D1531),
        bg3 = Color(0xFF2C2145),
        border = Color(0x29F0D6FF),
        accent = Color(0xFFC9A6F0),
        accentStrong = Color(0xFFDDC0FA),
        accentDim = Color(0xFFA87EBE),
        accentInk = Color(0xFF1B0F30),
        textPrimary = Color(0xFFF6F1FB),
        textSecondary = Color(0xFFC0B2D2),
        textMuted = Color(0xFF8A7BA0),
        danger = Color(0xFFE29CB0),
        success = Color(0xFF9CC6A8),
        brown = Color(0xFF7A5CB0),
        gold = Color(0xFFE6B98A),
        burgundy = Color(0xFFB05CA0),
        cream = Color(0xFFF6F1FB),
        logoBg = Color(0xFF1C1334),
        logoFur = Color(0xFFF6F1FB),
        logoAccent = Color(0xFFF0B357),
        logoBand = Color(0xFFB98AD6),
        logoInk = Color(0xFF1B0F30),
        dots = listOf(Color(0xFF7C4DF0), Color(0xFFA855F7), Color(0xFFE06BC0)),
        wallpaper = listOf(
            WallBlob(Color(0x66E696C8), 0.60f, 0.12f, 0.58f),
            WallBlob(Color(0x75946CD8), 0.24f, 0.22f, 0.62f),
            WallBlob(Color(0x705E3EA0), 0.76f, 0.94f, 0.64f),
        )
    )

    val Forest = WojoPalette(
        id = "sage",
        label = "Forest",
        isDark = true,
        bg = Color(0xFF0D1310),
        bg2 = Color(0x8C121A15),
        bg3 = Color(0xFF1E2A21),
        border = Color(0x29D6F0DC),
        accent = Color(0xFF9EC77F),
        accentStrong = Color(0xFFBEDCA6),
        accentDim = Color(0xFF86A374),
        accentInk = Color(0xFF12220A),
        textPrimary = Color(0xFFEFF4EF),
        textSecondary = Color(0xFFB0C1B4),
        textMuted = Color(0xFF7C8D80),
        danger = Color(0xFFDD9C9C),
        success = Color(0xFF9CC6A8),
        brown = Color(0xFF6B8A5C),
        gold = Color(0xFFD9B26A),
        burgundy = Color(0xFFA06B7C),
        cream = Color(0xFFEFF4EF),
        logoBg = Color(0xFF0F1712),
        logoFur = Color(0xFFEFF4EF),
        logoAccent = Color(0xFFE8B45F),
        logoBand = Color(0xFF86A374),
        logoInk = Color(0xFF12220A),
        dots = listOf(Color(0xFF2E6B3E), Color(0xFF4E8C57), Color(0xFF8FC49A)),
        wallpaper = listOf(
            WallBlob(Color(0x6B96B68A), 0.22f, 0.14f, 0.60f),
            WallBlob(Color(0x6660846C), 0.84f, 0.18f, 0.60f),
            WallBlob(Color(0x6B466852), 0.74f, 0.92f, 0.64f),
        )
    )

    val Noir = WojoPalette(
        id = "noir",
        label = "Noir",
        isDark = true,
        bg = Color(0xFF0E0E10),
        bg2 = Color(0x8C151518),
        bg3 = Color(0xFF222227),
        border = Color(0x24FFFFFF),
        accent = Color(0xFFD9B26A),
        accentStrong = Color(0xFFEFD096),
        accentDim = Color(0xFFB8944E),
        accentInk = Color(0xFF1C1608),
        textPrimary = Color(0xFFF4F3F1),
        textSecondary = Color(0xFFADAAA4),
        textMuted = Color(0xFF787670),
        danger = Color(0xFFDDA0A0),
        success = Color(0xFFA8BE9C),
        brown = Color(0xFF6E6A62),
        gold = Color(0xFFD9B26A),
        burgundy = Color(0xFF8A6A6A),
        cream = Color(0xFFF4F3F1),
        logoBg = Color(0xFF131316),
        logoFur = Color(0xFFF4F3F1),
        logoAccent = Color(0xFFD9B26A),
        logoBand = Color(0xFFB8944E),
        logoInk = Color(0xFF1C1608),
        dots = listOf(Color(0xFF6E6A62), Color(0xFFD9B26A), Color(0xFFE8E4DA)),
        wallpaper = listOf(
            WallBlob(Color(0x3DCEB282), 0.30f, 0.16f, 0.60f),
            WallBlob(Color(0x42787880), 0.82f, 0.26f, 0.60f),
            WallBlob(Color(0x99141418), 0.60f, 0.96f, 0.66f),
        )
    )

    val Champagne = WojoPalette(
        id = "champagne",
        label = "Champagne",
        isDark = false,
        bg = Color(0xFFF3ECE0),
        bg2 = Color(0x99FFFFFF),
        bg3 = Color(0xFFE8DECE),
        border = Color(0x24000000),
        accent = Color(0xFFB57A45),
        accentStrong = Color(0xFF9C6636),
        accentDim = Color(0xFFC99A6E),
        accentInk = Color(0xFFFFFFFF),
        textPrimary = Color(0xFF2A211A),
        textSecondary = Color(0xFF6B5B4A),
        textMuted = Color(0xFF9A8A78),
        danger = Color(0xFFA9544B),
        success = Color(0xFF6F8759),
        brown = Color(0xFF8B6A3C),
        gold = Color(0xFFC08A45),
        burgundy = Color(0xFF9A5B72),
        cream = Color(0xFFFFFFFF),
        logoBg = Color(0xFF1A1510),
        logoFur = Color(0xFFFBF5EA),
        logoAccent = Color(0xFFF0B357),
        logoBand = Color(0xFFD89A45),
        logoInk = Color(0xFF1B1410),
        dots = listOf(Color(0xFFCBB088), Color(0xFFB57A45), Color(0xFFFBF5EA)),
        wallpaper = listOf(
            WallBlob(Color(0xF2F0DFC4), 0.18f, 0.12f, 0.60f),
            WallBlob(Color(0xF2D9C29A), 0.86f, 0.16f, 0.62f),
            WallBlob(Color(0xEBE8C9A0), 0.80f, 0.90f, 0.62f),
        )
    )

    val all: List<WojoPalette> = listOf(
        MidnightAero, Mocha, Aurora, Ocean, Ember, Sunset, Purple, Forest, Noir, Champagne
    )

    val default: WojoPalette = MidnightAero

    fun byId(id: String?): WojoPalette =
        all.firstOrNull { it.id == id } ?: default
}
