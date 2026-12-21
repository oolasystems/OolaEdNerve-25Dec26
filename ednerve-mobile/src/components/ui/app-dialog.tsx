
/* src/components/ui/app-dialog.tsx */

import React from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAppColors } from "@/hooks/use-app-colors";

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
};

export const AppDialogHost: React.FC<Props> = ({
  visible,
  onClose,
  title,
  children,
}) => {
  const COLORS = useAppColors();

  if (!visible) {
    return null;
  }

  return (
    <Modal
      transparent
      visible={visible}
      onRequestClose={onClose}
      animationType="fade"
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close dialog"
      />

      <View style={styles.container}>
        {title && (
          <Text style={[styles.title, { color: COLORS.text }]}>
            {title}
          </Text>
        )}
        {children}
        <Pressable
          style={styles.closeButton}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Text style={[styles.closeText, { color: COLORS.primary }]}>
            Close
          </Text>
        </Pressable>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  container: {
    margin: 32,
    padding: 20,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 16,
  },
  closeButton: {
    marginTop: 16,
    alignItems: "center",
  },
  closeText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
