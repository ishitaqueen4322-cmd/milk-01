import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  ScrollView,
  Platform,
  Modal,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import {
  getCustomers,
  addCustomer,
  addMilkEntry,
  deleteCustomer,
  clearCustomerRecords,
  Customer,
} from "@/lib/storage";

export default function OwnerDashboardScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [custName, setCustName] = useState("");
  const [custPass, setCustPass] = useState("");
  const [custRate, setCustRate] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [milkQty, setMilkQty] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [pickerType, setPickerType] = useState<"milk" | "delete">("milk");
  const [activeSection, setActiveSection] = useState<"add" | "milk" | null>(null);

  const loadCustomers = useCallback(async () => {
    const data = await getCustomers();
    setCustomers(data);
    if (data.length > 0 && !selectedCustomerId) {
      setSelectedCustomerId(data[0].id);
    }
  }, [selectedCustomerId]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  const handleAddCustomer = async () => {
    if (!custName.trim() || !custPass.trim() || !custRate.trim()) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }
    const rate = Number(custRate);
    if (isNaN(rate) || rate <= 0) {
      Alert.alert("Error", "Enter a valid rate");
      return;
    }
    try {
      const updated = await addCustomer(custName.trim(), custPass.trim(), rate);
      setCustomers(updated);
      setCustName("");
      setCustPass("");
      setCustRate("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Customer added successfully");
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to add customer");
    }
  };

  const handleAddMilk = async () => {
    if (!selectedCustomerId || !milkQty.trim()) {
      Alert.alert("Error", "Select customer and enter quantity");
      return;
    }
    const qty = Number(milkQty);
    if (isNaN(qty) || qty <= 0) {
      Alert.alert("Error", "Enter a valid quantity");
      return;
    }
    try {
      const updated = await addMilkEntry(selectedCustomerId, qty);
      setCustomers(updated);
      setMilkQty("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", `${qty}L milk added for ${selectedCustomer?.name}`);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to add milk");
    }
  };

  const handleDeleteCustomer = (customer: Customer) => {
    Alert.alert(
      "Delete Customer",
      `Are you sure you want to delete ${customer.name}? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const updated = await deleteCustomer(customer.id);
            setCustomers(updated);
            if (selectedCustomerId === customer.id) {
              setSelectedCustomerId(updated.length > 0 ? updated[0].id : "");
            }
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setShowDeleteModal(false);
          },
        },
      ]
    );
  };

  const handleClearRecords = (customer: Customer) => {
    Alert.alert(
      "Clear Records",
      `Clear all milk records for ${customer.name}? Bill will reset to 0.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            const updated = await clearCustomerRecords(customer.id);
            setCustomers(updated);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/");
  };

  const openPicker = (type: "milk" | "delete") => {
    setPickerType(type);
    setShowCustomerPicker(true);
  };

  return (
    <LinearGradient
      colors={[Colors.primaryGradientStart, Colors.primaryGradientMid, Colors.primaryGradientEnd]}
      style={styles.container}
    >
      <View
        style={[
          styles.headerBar,
          { paddingTop: (Platform.OS === "web" ? webTopInset : insets.top) + 12 },
        ]}
      >
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Owner Dashboard</Text>
          <Pressable onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color={Colors.white} />
          </Pressable>
        </View>
        <Text style={styles.headerSub}>
          {customers.length} customer{customers.length !== 1 ? "s" : ""}
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: (Platform.OS === "web" ? webBottomInset : insets.bottom) + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Pressable
            style={styles.sectionHeader}
            onPress={() => setActiveSection(activeSection === "add" ? null : "add")}
          >
            <View style={styles.sectionHeaderLeft}>
              <View style={[styles.sectionIcon, { backgroundColor: Colors.successLight }]}>
                <Ionicons name="person-add" size={18} color={Colors.success} />
              </View>
              <Text style={styles.sectionTitle}>Add Customer</Text>
            </View>
            <Ionicons
              name={activeSection === "add" ? "chevron-up" : "chevron-down"}
              size={20}
              color={Colors.cardSubtext}
            />
          </Pressable>

          {activeSection === "add" && (
            <View style={styles.sectionContent}>
              <TextInput
                style={styles.input}
                placeholder="Customer Name"
                placeholderTextColor={Colors.cardSubtext}
                value={custName}
                onChangeText={setCustName}
                autoCapitalize="words"
              />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={Colors.cardSubtext}
                secureTextEntry
                value={custPass}
                onChangeText={setCustPass}
              />
              <TextInput
                style={styles.input}
                placeholder="Rate per Liter (Rs)"
                placeholderTextColor={Colors.cardSubtext}
                keyboardType="numeric"
                value={custRate}
                onChangeText={setCustRate}
              />
              <Pressable
                style={({ pressed }) => [styles.actionBtn, pressed && styles.btnPressed]}
                onPress={handleAddCustomer}
              >
                <Ionicons name="add-circle" size={20} color={Colors.white} />
                <Text style={styles.actionBtnText}>Add Customer</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Pressable
            style={styles.sectionHeader}
            onPress={() => setActiveSection(activeSection === "milk" ? null : "milk")}
          >
            <View style={styles.sectionHeaderLeft}>
              <View style={[styles.sectionIcon, { backgroundColor: "#e0f2fe" }]}>
                <MaterialCommunityIcons name="water" size={18} color={Colors.accent} />
              </View>
              <Text style={styles.sectionTitle}>Milk Entry</Text>
            </View>
            <Ionicons
              name={activeSection === "milk" ? "chevron-up" : "chevron-down"}
              size={20}
              color={Colors.cardSubtext}
            />
          </Pressable>

          {activeSection === "milk" && (
            <View style={styles.sectionContent}>
              {customers.length === 0 ? (
                <Text style={styles.emptyText}>No customers added yet</Text>
              ) : (
                <>
                  <Pressable style={styles.pickerBtn} onPress={() => openPicker("milk")}>
                    <Text style={styles.pickerText}>
                      {selectedCustomer?.name || "Select Customer"}
                    </Text>
                    <Ionicons name="chevron-down" size={18} color={Colors.cardSubtext} />
                  </Pressable>
                  <TextInput
                    style={styles.input}
                    placeholder="Milk in Liters"
                    placeholderTextColor={Colors.cardSubtext}
                    keyboardType="numeric"
                    value={milkQty}
                    onChangeText={setMilkQty}
                  />
                  <Pressable
                    style={({ pressed }) => [
                      styles.actionBtn,
                      { backgroundColor: Colors.accent },
                      pressed && styles.btnPressed,
                    ]}
                    onPress={handleAddMilk}
                  >
                    <MaterialCommunityIcons name="water-plus" size={20} color={Colors.white} />
                    <Text style={styles.actionBtnText}>Add Milk</Text>
                  </Pressable>
                </>
              )}
            </View>
          )}
        </View>

        <Text style={styles.listTitle}>All Customers</Text>

        {customers.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="people-outline" size={40} color={Colors.cardSubtext} />
            <Text style={styles.emptyCardText}>No customers yet</Text>
            <Text style={styles.emptyCardSub}>Tap "Add Customer" above to get started</Text>
          </View>
        ) : (
          customers.map((c) => (
            <View key={c.id} style={styles.customerCard}>
              <View style={styles.customerInfo}>
                <View style={styles.customerAvatar}>
                  <Text style={styles.customerAvatarText}>
                    {c.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.customerDetails}>
                  <Text style={styles.customerName}>{c.name}</Text>
                  <Text style={styles.customerMeta}>
                    Rate: Rs {c.rate}/L  |  Total: {c.totalMilk}L  |  Rs {c.totalAmount}
                  </Text>
                </View>
              </View>
              <View style={styles.customerActions}>
                <Pressable
                  onPress={() => handleClearRecords(c)}
                  style={styles.smallBtn}
                >
                  <Feather name="refresh-ccw" size={16} color={Colors.warning} />
                </Pressable>
                <Pressable
                  onPress={() => handleDeleteCustomer(c)}
                  style={styles.smallBtn}
                >
                  <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showCustomerPicker} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowCustomerPicker(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Select Customer</Text>
            <ScrollView style={styles.modalList}>
              {customers.map((c) => (
                <Pressable
                  key={c.id}
                  style={[
                    styles.modalItem,
                    c.id === selectedCustomerId && styles.modalItemSelected,
                  ]}
                  onPress={() => {
                    setSelectedCustomerId(c.id);
                    setShowCustomerPicker(false);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      c.id === selectedCustomerId && styles.modalItemTextSelected,
                    ]}
                  >
                    {c.name}
                  </Text>
                  {c.id === selectedCustomerId && (
                    <Ionicons name="checkmark" size={20} color={Colors.accent} />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={showDeleteModal} transparent animationType="slide">
        <Pressable style={styles.modalOverlay} onPress={() => setShowDeleteModal(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Delete Customer</Text>
            <ScrollView style={styles.modalList}>
              {customers.map((c) => (
                <Pressable
                  key={c.id}
                  style={styles.modalItem}
                  onPress={() => handleDeleteCustomer(c)}
                >
                  <Text style={styles.modalItemText}>{c.name}</Text>
                  <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBar: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: Colors.white,
  },
  headerSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.5)",
    marginTop: 4,
  },
  scroll: {
    flex: 1,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    marginBottom: 16,
    overflow: "hidden",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.cardText,
  },
  sectionContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  input: {
    backgroundColor: Colors.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    padding: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.cardText,
  },
  pickerBtn: {
    backgroundColor: Colors.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pickerText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: Colors.cardText,
  },
  actionBtn: {
    backgroundColor: Colors.primaryGradientMid,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  actionBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.white,
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.cardSubtext,
    textAlign: "center",
    padding: 8,
  },
  listTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.7)",
    marginBottom: 12,
    marginTop: 8,
  },
  emptyCard: {
    backgroundColor: "rgba(255,255,255,0.07)",
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    gap: 8,
  },
  emptyCardText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.5)",
  },
  emptyCardSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.35)",
  },
  customerCard: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  customerInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  customerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.primaryGradientMid,
    alignItems: "center",
    justifyContent: "center",
  },
  customerAvatarText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: Colors.white,
  },
  customerDetails: {
    flex: 1,
  },
  customerName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.cardText,
  },
  customerMeta: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.cardSubtext,
    marginTop: 2,
  },
  customerActions: {
    flexDirection: "row",
    gap: 6,
  },
  smallBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "60%",
    paddingBottom: 34,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.separator,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.cardText,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  modalList: {
    paddingHorizontal: 20,
  },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.separator,
  },
  modalItemSelected: {
    backgroundColor: "rgba(0,180,216,0.06)",
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  modalItemText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.cardText,
  },
  modalItemTextSelected: {
    color: Colors.accent,
    fontFamily: "Inter_600SemiBold",
  },
});
