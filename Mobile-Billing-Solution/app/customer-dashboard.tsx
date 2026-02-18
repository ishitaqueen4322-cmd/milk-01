import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
  Linking,
  Share,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import Colors from "@/constants/colors";
import { getCustomerById, Customer } from "@/lib/storage";

function MiniBarChart({ records }: { records: { date: string; qty: number }[] }) {
  if (records.length === 0) return null;
  const maxQty = Math.max(...records.map((r) => r.qty), 1);
  const lastRecords = records.slice(-10);

  return (
    <View style={chartStyles.container}>
      <View style={chartStyles.bars}>
        {lastRecords.map((r, i) => {
          const height = (r.qty / maxQty) * 100;
          return (
            <View key={i} style={chartStyles.barGroup}>
              <Text style={chartStyles.barValue}>{r.qty}L</Text>
              <View style={chartStyles.barTrack}>
                <LinearGradient
                  colors={[Colors.accent, Colors.accentLight]}
                  style={[chartStyles.bar, { height: `${Math.max(height, 8)}%` as any }]}
                />
              </View>
              <Text style={chartStyles.barLabel} numberOfLines={1}>
                {r.date.split("/").slice(0, 2).join("/")}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const chartStyles = StyleSheet.create({
  container: {
    marginTop: 8,
  },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
    height: 140,
  },
  barGroup: {
    flex: 1,
    alignItems: "center",
    height: "100%" as any,
    justifyContent: "flex-end",
  },
  barValue: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    color: Colors.accent,
    marginBottom: 4,
  },
  barTrack: {
    width: "100%" as any,
    height: 100,
    backgroundColor: Colors.inputBg,
    borderRadius: 6,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  bar: {
    width: "100%" as any,
    borderRadius: 6,
    minHeight: 8,
  },
  barLabel: {
    fontSize: 9,
    fontFamily: "Inter_400Regular",
    color: Colors.cardSubtext,
    marginTop: 4,
    textAlign: "center",
  },
});

export default function CustomerDashboardScreen() {
  const insets = useSafeAreaInsets();
  const { customerId } = useLocalSearchParams<{ customerId: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [message, setMessage] = useState("");
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const loadCustomer = useCallback(async () => {
    if (customerId) {
      const c = await getCustomerById(customerId);
      setCustomer(c);
    }
  }, [customerId]);

  useEffect(() => {
    loadCustomer();
  }, [loadCustomer]);

  const generateMessage = () => {
    if (!customer) return;
    const msg = `\u0928\u092e\u0938\u094d\u0915\u093e\u0930 ${customer.name}\n\u092f\u093e \u092e\u0939\u093f\u0928\u094d\u092f\u093e\u0924 \u0924\u0941\u092e\u094d\u0939\u093e\u0932\u093e ${customer.totalMilk} \u0932\u093f\u091f\u0930 \u0926\u0942\u0927 \u092e\u093f\u0933\u093e\u0932\u0947 \u0906\u0939\u0947.\nRate: Rs ${customer.rate}/L\nTotal Bill: Rs ${customer.totalAmount}`;
    setMessage(msg);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const downloadCSV = async () => {
    if (!customer) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    let csv = "Date,Milk(L)\n";
    customer.records.forEach((r) => {
      csv += `${r.date},${r.qty}\n`;
    });
    csv += `\nTotal Milk,${customer.totalMilk}\nTotal Bill,${customer.totalAmount}`;

    if (Platform.OS === "web") {
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${customer.name}_Bill.csv`;
      link.click();
      URL.revokeObjectURL(url);
      return;
    }

    try {
      const fileUri =
        FileSystem.documentDirectory + `${customer.name}_Bill.csv`;
      await FileSystem.writeAsStringAsync(fileUri, csv);
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: "text/csv",
          dialogTitle: "Download Bill",
        });
      } else {
        Alert.alert("Saved", `Bill saved to ${fileUri}`);
      }
    } catch {
      Alert.alert("Error", "Could not save file");
    }
  };

  const downloadPDF = async () => {
    if (!customer) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    let rows = "";
    customer.records.forEach((r) => {
      rows += `<tr><td>${r.date}</td><td>${r.qty} L</td><td>Rs ${(r.qty * customer.rate).toFixed(2)}</td></tr>`;
    });

    const html = `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #1a1a2e; }
            h1 { color: #203a43; border-bottom: 2px solid #203a43; padding-bottom: 8px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            th { background: #203a43; color: white; padding: 10px; text-align: left; }
            td { padding: 8px 10px; border-bottom: 1px solid #e5e7eb; }
            tr:nth-child(even) { background: #f3f4f6; }
            .summary { margin-top: 20px; background: #f3f4f6; padding: 16px; border-radius: 8px; }
            .summary p { margin: 6px 0; font-size: 16px; }
            .total { font-weight: bold; font-size: 18px; color: #203a43; }
          </style>
        </head>
        <body>
          <h1>Milk Delivery Bill</h1>
          <p><strong>Customer:</strong> ${customer.name}</p>
          <p><strong>Rate:</strong> Rs ${customer.rate}/Liter</p>
          <table>
            <tr><th>Date</th><th>Milk</th><th>Amount</th></tr>
            ${rows}
          </table>
          <div class="summary">
            <p class="total">Total Milk: ${customer.totalMilk} Liters</p>
            <p class="total">Total Bill: Rs ${customer.totalAmount}</p>
          </div>
        </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: "Download PDF Bill",
        });
      }
    } catch {
      Alert.alert("Error", "Could not generate PDF");
    }
  };

  const shareWhatsApp = () => {
    if (!customer) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const msg = encodeURIComponent(
      `\u0928\u092e\u0938\u094d\u0915\u093e\u0930 ${customer.name}\nTotal Milk: ${customer.totalMilk} L\nRate: Rs ${customer.rate}/L\nTotal Bill: Rs ${customer.totalAmount}`
    );
    Linking.openURL(`https://wa.me/?text=${msg}`);
  };

  const shareBill = async () => {
    if (!customer) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const msg = `Milk Bill - ${customer.name}\n\nTotal Milk: ${customer.totalMilk} L\nRate: Rs ${customer.rate}/L\nTotal Bill: Rs ${customer.totalAmount}\n\nRecords:\n${customer.records.map((r) => `${r.date}: ${r.qty}L`).join("\n")}`;
    try {
      await Share.share({ message: msg });
    } catch {
      Alert.alert("Error", "Could not share");
    }
  };

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/");
  };

  if (!customer) {
    return (
      <LinearGradient
        colors={[Colors.primaryGradientStart, Colors.primaryGradientMid, Colors.primaryGradientEnd]}
        style={[styles.container, { justifyContent: "center", alignItems: "center" }]}
      >
        <Text style={{ color: Colors.white, fontFamily: "Inter_500Medium", fontSize: 16 }}>
          Loading...
        </Text>
      </LinearGradient>
    );
  }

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
          <Pressable onPress={handleLogout}>
            <Ionicons name="arrow-back" size={24} color={Colors.white} />
          </Pressable>
          <Text style={styles.headerTitle}>Welcome, {customer.name}</Text>
          <Pressable onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color={Colors.white} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: (Platform.OS === "web" ? webBottomInset : insets.bottom) + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: "#e0f2fe" }]}>
            <MaterialCommunityIcons name="water" size={24} color={Colors.accent} />
            <Text style={styles.summaryValue}>{customer.totalMilk} L</Text>
            <Text style={styles.summaryLabel}>Total Milk</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: Colors.successLight }]}>
            <MaterialCommunityIcons name="currency-inr" size={24} color={Colors.success} />
            <Text style={styles.summaryValue}>Rs {customer.totalAmount}</Text>
            <Text style={styles.summaryLabel}>Total Bill</Text>
          </View>
        </View>

        <View style={styles.rateCard}>
          <Feather name="tag" size={16} color={Colors.accent} />
          <Text style={styles.rateText}>Rate: Rs {customer.rate} per Liter</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Milk Delivery Chart</Text>
          {customer.records.length > 0 ? (
            <MiniBarChart records={customer.records} />
          ) : (
            <View style={styles.emptyChart}>
              <Ionicons name="bar-chart-outline" size={32} color={Colors.cardSubtext} />
              <Text style={styles.emptyText}>No records yet</Text>
            </View>
          )}
        </View>

        {customer.records.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Recent Records</Text>
            {customer.records.slice(-7).reverse().map((r, i) => (
              <View
                key={i}
                style={[
                  styles.recordRow,
                  i < Math.min(customer.records.length, 7) - 1 && styles.recordBorder,
                ]}
              >
                <View style={styles.recordLeft}>
                  <Ionicons name="calendar-outline" size={16} color={Colors.cardSubtext} />
                  <Text style={styles.recordDate}>{r.date}</Text>
                </View>
                <Text style={styles.recordQty}>{r.qty} L</Text>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.sectionLabel}>Actions</Text>

        <View style={styles.actionsGrid}>
          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && styles.btnPressed]}
            onPress={downloadCSV}
          >
            <View style={[styles.actionIcon, { backgroundColor: "#dcfce7" }]}>
              <Feather name="file-text" size={20} color={Colors.success} />
            </View>
            <Text style={styles.actionText}>Download CSV</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && styles.btnPressed]}
            onPress={downloadPDF}
          >
            <View style={[styles.actionIcon, { backgroundColor: "#fee2e2" }]}>
              <Feather name="file" size={20} color={Colors.danger} />
            </View>
            <Text style={styles.actionText}>Download PDF</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && styles.btnPressed]}
            onPress={shareWhatsApp}
          >
            <View style={[styles.actionIcon, { backgroundColor: "#dcfce7" }]}>
              <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
            </View>
            <Text style={styles.actionText}>WhatsApp</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && styles.btnPressed]}
            onPress={shareBill}
          >
            <View style={[styles.actionIcon, { backgroundColor: "#e0f2fe" }]}>
              <Feather name="share-2" size={20} color={Colors.accent} />
            </View>
            <Text style={styles.actionText}>Share Bill</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <View style={styles.messageHeader}>
            <Text style={styles.cardTitle}>Message / Notification</Text>
            <Pressable
              style={({ pressed }) => [styles.genBtn, pressed && styles.btnPressed]}
              onPress={generateMessage}
            >
              <Feather name="message-circle" size={16} color={Colors.white} />
              <Text style={styles.genBtnText}>Generate</Text>
            </Pressable>
          </View>
          {message ? (
            <View style={styles.messageBox}>
              <Text style={styles.messageText}>{message}</Text>
            </View>
          ) : (
            <Text style={styles.emptyText}>Tap generate to create a notification message</Text>
          )}
        </View>
      </ScrollView>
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
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: Colors.white,
    flex: 1,
    textAlign: "center",
  },
  scroll: { flex: 1 },
  summaryRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    gap: 6,
  },
  summaryValue: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.cardText,
  },
  summaryLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: Colors.cardSubtext,
  },
  rateCard: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  rateText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.8)",
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.cardText,
    marginBottom: 12,
  },
  emptyChart: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 20,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: Colors.cardSubtext,
    textAlign: "center",
  },
  recordRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
  },
  recordBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.separator,
  },
  recordLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  recordDate: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.cardText,
  },
  recordQty: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.accent,
  },
  sectionLabel: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "rgba(255,255,255,0.7)",
    marginBottom: 12,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  actionCard: {
    width: "48%" as any,
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    gap: 8,
    flexGrow: 1,
    flexBasis: "45%" as any,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.cardText,
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  messageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  genBtn: {
    backgroundColor: Colors.primaryGradientMid,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  genBtnText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: Colors.white,
  },
  messageBox: {
    backgroundColor: Colors.inputBg,
    borderRadius: 12,
    padding: 14,
  },
  messageText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.cardText,
    lineHeight: 22,
  },
});
