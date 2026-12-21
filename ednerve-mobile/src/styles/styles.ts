
// src/styles/styles.ts
import { StyleSheet } from "react-native";
import { getColors } from "@/constants/theme";
import { useTheme } from "@/contexts/theme-context";

export const useStyles = () => {
  const { resolvedMode } = useTheme();
  const COLORS = getColors(resolvedMode);

  const SURFACE = COLORS.surface;
  const SURFACE_SOFT = COLORS.background;
  const OVERLAY = COLORS.cardShadow;
  const SKELETON = COLORS.skeleton;
  const CHIP_BG = COLORS.card;

  return StyleSheet.create({
    /* ========== LAYOUT ========== */
    root: {
      flex: 1,
    },

    safeArea: {
      flex: 1,
      backgroundColor: SURFACE_SOFT,
    },

    appContainer: {
      flex: 1,
    },

    content: {
      flex: 1,
    },

    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },

    container: {
      flex: 1,
      padding: 10,
      backgroundColor: SURFACE_SOFT,
      marginTop: 0,
      textAlign: "left",
    },
    contentContainer: {
      paddingVertical: 0,
      paddingHorizontal: 0,
    },
    formContainer: {
      flex: 1,
      padding: 10,
      paddingBottom: 120,
      backgroundColor: SURFACE_SOFT,
    },

    /* ========== TEXT ========== */
    welcome: {
      fontSize: 26,
      fontWeight: "700",
      color: COLORS.primary,
      marginBottom: 12,
      letterSpacing: 0.5,
    },
    title: {
      fontSize: 22,
      fontWeight: "700",
      color: COLORS.text,
      marginBottom: 10,
      textAlign: "center",
    },
    subtitle: {
      fontSize: 16,
      fontWeight: "700",
      color: COLORS.text,
      marginBottom: 10,
      textAlign: "center",
    },
    description: {
      fontSize: 16,
      marginBottom: 8,
      color: COLORS.textSecondary,
      textAlign: "center",
    },
    text: {
      fontSize: 16,
      color: COLORS.textSecondary,
      marginVertical: 8,
      lineHeight: 24,
    },
    link: {
      color: COLORS.primary,
      textDecorationLine: "underline",
      textAlign: "center",
    },
    label: {
      fontSize: 14,
      marginTop: 8,
      paddingBottom: 10,
      color: COLORS.text,
    },
    mutedText: {
      fontSize: 13,
      color: COLORS.textMuted,
      textAlign: "center",
    },
    errorText: {
      fontSize: 12,
      fontWeight: "500",
      color: COLORS.danger,
      marginBottom: 4,
    },

    /* ========== MEDIA ========== */
    image: {
      width: 240,
      height: 240,
      marginBottom: 0,
      alignSelf: "center",
    },
    logo: {
      width: 280,
      height: 280,
    },

    /* ========== INPUTS ========== */
    textInput: {
      height: 46,
      minHeight: 46,
      borderColor: COLORS.primary,
      borderWidth: 1.5,
      paddingHorizontal: 10,
      backgroundColor: COLORS.card,
      color: COLORS.text,
      fontSize: 16,
      marginBottom: 10,
      shadowColor: COLORS.cardShadow,
      shadowOpacity: 0.1,
      shadowOffset: { width: 0, height: 1 },
      shadowRadius: 2,
      elevation: 1,
    },
    dateInput: {
      height: 46,
      minHeight: 46,
      borderColor: COLORS.primary,
      borderWidth: 1.5,
      paddingVertical: 10,
      paddingHorizontal: 10,
      backgroundColor: COLORS.card,
      justifyContent: "center",
      color: COLORS.text,
      fontSize: 16,
      marginBottom: 10,
      shadowColor: COLORS.cardShadow,
      shadowOpacity: 0.1,
      shadowOffset: { width: 0, height: 1 },
      shadowRadius: 2,
      elevation: 1,
    },
    dateText: {
      color: COLORS.text,
      fontSize: 16,
    },

    /* ========== BUTTONS ========== */

    button: {
      minHeight: 46,
      backgroundColor: COLORS.primary,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 0,
      marginVertical: 10,

      alignItems: "center",
      justifyContent: "center",

      shadowColor: COLORS.cardShadow,
      shadowOpacity: 0.15,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 6,
      elevation: 2,
    },

    circularButton: {
      backgroundColor: COLORS.primary,
      width: 48,
      height: 48,
      borderRadius: 0,

      alignItems: "center",
      justifyContent: "center",

      shadowColor: COLORS.cardShadow,
      shadowOpacity: 0.15,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 6,
      elevation: 2,
    },

    smallButton: {
      minHeight: 46,
      backgroundColor: COLORS.primary,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 0,

      alignItems: "center",
      justifyContent: "center",

      shadowColor: COLORS.cardShadow,
      shadowOpacity: 0.12,
      shadowOffset: { width: 0, height: 1 },
      shadowRadius: 4,
      elevation: 1,
    },

    otpButton: {
      backgroundColor: COLORS.primary,
      height: 48,
      minWidth: 88,
      paddingHorizontal: 12,
      borderRadius: 0,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,

      shadowColor: COLORS.cardShadow,
      shadowOpacity: 0.15,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 6,
      elevation: 2,
    },

    disabledButton: {
      backgroundColor: COLORS.disabled,

      shadowColor: COLORS.cardShadow,
      shadowOpacity: 0.1,
      shadowOffset: { width: 0, height: 1 },
      shadowRadius: 3,
      elevation: 1,
    },

    buttonText: {
      color: COLORS.badgeText,
      fontSize: 16,
      fontWeight: "600",
      letterSpacing: 0.4,
    },

    smallButtonText: {
      color: COLORS.badgeText,
      fontSize: 14,
      fontWeight: "600",
    },

    disabledButtonText: {
      color: COLORS.badgeText,
      opacity: 0.7,
      fontSize: 14,
      fontWeight: "600",
    },

    phoneRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },

    phoneInput: {
      flex: 1,
      minWidth: 0,
    },

    /* ========== DROPDOWN & PICKER ========== */
    dropdownWrapper: {
      height: 46,
      minHeight: 46,
      borderWidth: 1.5,
      borderColor: COLORS.primary,
      backgroundColor: COLORS.card,
      borderRadius: 0,
      paddingHorizontal: 10,
      justifyContent: "center",
      marginBottom: 10,
      shadowColor: COLORS.cardShadow,
      shadowOpacity: 0.1,
      shadowOffset: { width: 0, height: 1 },
      shadowRadius: 2,
      elevation: 1,
    },
    dropdown: {
      borderWidth: 0,
      margin: 0,
      padding: 0,
      backgroundColor: "transparent",
    },
    dropdownText: {
      fontSize: 12,
      color: COLORS.text,
    },
    picker: {
      height: 46,
      width: "100%",
      color: COLORS.text,
    },

    /* ========== SCREEN HEADER ========== */
    screenHeader: {
      flexDirection: "column",
      alignItems: "stretch",
      marginBottom: 14,
      gap: 6,
    },
    screenHeaderContent: {
      flex: 1,
      minWidth: 0,
    },
    screenHeaderTitleRow: {
      width: "100%",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    screenHeaderBackButton: {
      minHeight: 34,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderWidth: 1,
      borderColor: COLORS.primary,
      borderRadius: 0,
      backgroundColor: COLORS.card,
      flexShrink: 0,
    },
    screenHeaderBackText: {
      fontSize: 13,
      fontWeight: "600",
      color: COLORS.primary,
    },

    serviceDetails: {
      flexDirection: "row",
      gap: 28,
      marginTop: 10,
      marginBottom: 8,
    },
    serviceDetailItem: {
      gap: 3,
    },
    emptyState: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    },
    listContent: {
      paddingBottom: 30,
    },
    errorContainer: {
      padding: 10,
      marginBottom: 10,
      gap: 6,
    },

    /* ========== HEADER ========== */
    headerContainer: {
      width: "100%",
      height: 56,
      backgroundColor: COLORS.primary,
      justifyContent: "center",
      alignItems: "center",
      elevation: 5,
      shadowColor: COLORS.cardShadow,
      shadowOpacity: 0.15,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 6,
    },
    headerText: {
      color: COLORS.badgeText,
      fontSize: 20,
      fontWeight: "700",
      letterSpacing: 1,
    },

    /* ========== LIST / TABLE ========== */
    listHeader: {
      height: 46,
      flexDirection: "row",
      paddingVertical: 8,
      paddingHorizontal: 4,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: COLORS.primary,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.border,
    },
    listHeaderText: {
      fontSize: 16,
      fontWeight: "bold",
      textAlign: "right",
      color: COLORS.badgeText,
    },
    listRow: {
      flexDirection: "row",
      paddingVertical: 10,
      paddingHorizontal: 4,
      alignItems: "center",
      borderBottomWidth: 1,
      borderBottomColor: COLORS.border,
      backgroundColor: SURFACE,
    },
    listRowAlt: {
      backgroundColor: COLORS.lightGray,
    },

    /* ========== RADIO BUTTONS ========== */
    radioGroup: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginVertical: 8,
    },
    radioOption: {
      flexDirection: "row",
      alignItems: "center",
      marginRight: 16,
      marginBottom: 8,
    },
    radioOuter: {
      width: 20,
      height: 20,
      borderRadius: 0,
      borderWidth: 2,
      borderColor: COLORS.textSecondary,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: COLORS.card,
    },
    radioOuterSelected: {
      borderColor: COLORS.primary,
      backgroundColor: COLORS.primary,
    },
    radioInner: {
      width: 10,
      height: 10,
      borderRadius: 0,
      backgroundColor: COLORS.badgeText,
    },
    radioLabel: {
      marginLeft: 6,
      fontSize: 14,
      color: COLORS.textSecondary,
    },
    radioLabelSelected: {
      color: COLORS.primary,
      fontWeight: "600",
    },

    /* ========== GENERIC CARD ========== */
    card: {
      backgroundColor: SURFACE,
      borderRadius: 0,
      padding: 10,
      marginBottom: 10,
      elevation: 2,
      shadowColor: OVERLAY,
      shadowOpacity: 0.1,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
    },

    dashboardBadgeContainer: {
      alignSelf: "center",
      backgroundColor: COLORS.primary,
      paddingHorizontal: 20,
      paddingVertical: 6,
      borderRadius: 0,
      marginBottom: 15,
    },
    dashboardBadgeText: {
      fontSize: 16,
      color: COLORS.badgeText,
      fontWeight: "700",
    },

    /* ========== FEEDBACK LIST / FORMS ========== */
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    searchInput: {
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: 0,
      paddingHorizontal: 10,
      paddingVertical: 8,
      marginBottom: 12,
      backgroundColor: COLORS.card,
      color: COLORS.text,
    },
    sectionLabel: {
      fontSize: 14,
      fontWeight: "600",
      marginBottom: 4,
      color: COLORS.textSecondary,
    },
    chipsContainer: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 6,
    },

    chip: {
      height: 30,
      paddingHorizontal: 14,
      borderRadius: 0,
      borderWidth: 1,
      borderColor: COLORS.primary,
      backgroundColor: CHIP_BG,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 6,
      marginBottom: 4,
      shadowColor: COLORS.cardShadow,
      shadowOpacity: 0.08,
      shadowOffset: { width: 0, height: 1 },
      shadowRadius: 2,
      elevation: 1,
    },
    chipSelected: {
      backgroundColor: COLORS.primary,
      borderColor: COLORS.primary,
    },
    chipText: {
      fontSize: 12,
      fontWeight: "600",
      color: COLORS.primary,
      letterSpacing: 0.5,
    },
    chipTextSelected: {
      color: COLORS.badgeText,
      fontWeight: "700",
    },

    cardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 6,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: "700",
      flex: 1,
      marginRight: 8,
      color: COLORS.text,
    },

    settingsDescription: {
      marginTop: 4,
      marginBottom: 8,
      lineHeight: 16,
    },

    settingsThemeOptions: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 8,
      marginTop: 8,
    },
    statusBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 0,
      backgroundColor: COLORS.secondary,
    },
    statusText: {
      fontSize: 10,
      fontWeight: "700",
      color: COLORS.textSecondary,
    },
    issueType: {
      fontSize: 13,
      fontWeight: "600",
      marginBottom: 4,
      color: COLORS.textSecondary,
    },
    metaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    metaText: {
      fontSize: 11,
      color: COLORS.textSecondary,
    },
    replyBox: {
      backgroundColor: SURFACE_SOFT,
      borderRadius: 0,
      padding: 8,
      marginBottom: 8,
    },
    replyLabel: {
      fontSize: 12,
      fontWeight: "600",
      marginBottom: 2,
      color: COLORS.textSecondary,
    },
    replyText: {
      fontSize: 12,
      color: COLORS.text,
    },
    actionsRow: {
      flexDirection: "row",
      justifyContent: "flex-end",
      flexWrap: "wrap",
      gap: 8,
    } as any,
    actionButton: {
      minHeight: 46,
      paddingHorizontal: 12,
      paddingVertical: 8,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 0,
      marginLeft: 8,
    },
    actionButtonText: {
      fontSize: 12,
      color: COLORS.badgeText,
      fontWeight: "600",
    },
    editButton: {
      backgroundColor: COLORS.blue,
    },
    deleteButton: {
      backgroundColor: COLORS.danger,
    },
    replyButton: {
      backgroundColor: COLORS.success,
    },

    /* ========== SKELETONS ========== */
    skeletonBox: {
      borderRadius: 0,
      backgroundColor: COLORS.background,
      marginVertical: 8,
      opacity: 0.6,
    },
    skeleton: {
      borderRadius: 0,
      backgroundColor: SKELETON,
      marginVertical: 8,
      opacity: 0.4,
    },

    /* ========== GENERIC NUMBERS ========== */
    value: {
      marginTop: 4,
      fontSize: 18,
      fontWeight: "700",
    },
    subValue: {
      fontSize: 12,
      opacity: 0.7,
    },

    /* ========== MISC ========== */
    chartSurface: {
      backgroundColor: SURFACE,
    },
    usageLabelRow: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    /* ========== SETTINGS ========== */

    settingsHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },

    settingsHeaderTitle: {
      flex: 1,
      textAlign: "left",
      marginBottom: 0,
    },

    settingsToggleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },

    settingsToggleText: {
      flex: 1,
    },

    settingsCenter: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },

    settingsLoadingText: {
      marginTop: 12,
    },

    settingsFooter: {
      textAlign: "center",
      marginTop: 20,
      marginBottom: 8,
    },

    /* ========== LOGIN ========== */
    scrollContent: {
      paddingHorizontal: 24,
      paddingTop: 32,
      flexGrow: 1,
      justifyContent: "center",
    },
    hint: {
      textAlign: "center",
      marginBottom: 16,
      fontSize: 13,
      color: COLORS.textMuted,
    },
    input: {
      borderWidth: 1,
      borderRadius: 0,
      paddingHorizontal: 12,
      paddingVertical: 12,
      fontSize: 16,
      marginBottom: 10,
    },
    buttonRow: {
      flexDirection: "row",
      gap: 12,
      marginTop: 8,
    },
    buttonDisabled: {
      opacity: 0.5,
    },

    /* ========== TAB BAR ========== */
    tabBarContainer: {
      flexDirection: "row",
      alignItems: "stretch",
      justifyContent: "space-around",
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.tabBorderTop,
      paddingTop: 6,
      paddingBottom: 6,
      paddingHorizontal: 4,
      backgroundColor: COLORS.tabBg,
      shadowColor: COLORS.cardShadow,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.25,
      shadowRadius: 12,
      elevation: 10,
    },
    tabBarItem: {
      flex: 1,
      minWidth: 0,
      minHeight: 48,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 2,
      gap: 3,
    },
    tabBarPressed: {
      opacity: 0.65,
    },
    tabBarIconWrapper: {
      width: 28,
      height: 26,
      alignItems: "center",
      justifyContent: "center",
    },
    tabBarBadge: {
      position: "absolute",
      top: -4,
      right: -8,
      minWidth: 16,
      height: 16,
      borderRadius: 0,
      paddingHorizontal: 3,
      alignItems: "center",
      justifyContent: "center",
    },
    tabBarBadgeText: {
      fontSize: 9,
      fontWeight: "700",
      textAlign: "center",
    },
    tabBarLabel: {
      fontSize: 11,
      textAlign: "center",
      maxWidth: "100%",
    },
    activeIndicator: {
      position: "absolute",
      bottom: -6,
      width: 24,
      height: 3,
      borderRadius: 0,
    },

    /* ========== DRAWER ========== */
    drawerOverlay: {
      ...StyleSheet.absoluteFill,
      flexDirection: "row",
      zIndex: 1000,
      elevation: 10,
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: "rgba(0, 0, 0, 0.4)",
    },
    drawerContainer: {
      width: 280,
      maxWidth: "85%",
      height: "100%",
      backgroundColor: "#ffffff",
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: COLORS.border,
      elevation: 12,
    },
    drawerHeader: {
      minHeight: 64,
      paddingHorizontal: 20,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.border,
    },
    drawerHeaderTitle: {
      fontSize: 20,
      fontWeight: "700",
      color: COLORS.text,
    },
    drawerCloseButton: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
    },
    drawerCloseText: {
      fontSize: 30,
      lineHeight: 32,
      fontWeight: "300",
      color: COLORS.text,
    },
    drawerItemsContainer: {
      paddingVertical: 12,
      paddingHorizontal: 10,
      paddingBottom: 28,
    },
    drawerItem: {
      minHeight: 46,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 12,
      marginVertical: 2,
      borderRadius: 0,
      gap: 12,
    },
    drawerIconContainer: {
      width: 24,
      alignItems: "center",
      justifyContent: "center",
    },
    drawerItemText: {
      flex: 1,
      fontSize: 14,
      color: COLORS.text,
    },
    drawerItemActive: {
      backgroundColor: COLORS.tabBg,
    },
    drawerItemTextActive: {
      color: COLORS.tabActive,
      fontWeight: "600",
    },
    drawerItemPressed: {
      opacity: 0.7,
    },

    /* ========== DASHBOARD ========== */
    dashboardHeaderContainer: {
      padding: 10,
      width: "100%",
      backgroundColor: SURFACE_SOFT,
    },
  });
};

export const ROOT_CONTAINER_STYLE = StyleSheet.create({
  root: {
    flex: 1,
  },
}).root;
