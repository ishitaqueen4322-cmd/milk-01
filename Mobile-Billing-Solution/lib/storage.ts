import AsyncStorage from "@react-native-async-storage/async-storage";

export interface MilkRecord {
  date: string;
  qty: number;
}

export interface Customer {
  id: string;
  name: string;
  password: string;
  rate: number;
  totalMilk: number;
  totalAmount: number;
  records: MilkRecord[];
}

const CUSTOMERS_KEY = "milk_app_customers";
const OWNER_PIN_KEY = "milk_app_owner_pin";
const DEFAULT_PIN = "1234";

export async function getOwnerPin(): Promise<string> {
  const pin = await AsyncStorage.getItem(OWNER_PIN_KEY);
  return pin || DEFAULT_PIN;
}

export async function setOwnerPin(pin: string): Promise<void> {
  await AsyncStorage.setItem(OWNER_PIN_KEY, pin);
}

export async function getCustomers(): Promise<Customer[]> {
  const data = await AsyncStorage.getItem(CUSTOMERS_KEY);
  return data ? JSON.parse(data) : [];
}

export async function saveCustomers(customers: Customer[]): Promise<void> {
  await AsyncStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
}

export async function addCustomer(
  name: string,
  password: string,
  rate: number
): Promise<Customer[]> {
  const customers = await getCustomers();
  if (customers.length >= 100) throw new Error("Customer limit (100) reached");
  const id =
    Date.now().toString() + Math.random().toString(36).substr(2, 9);
  customers.push({
    id,
    name,
    password,
    rate,
    totalMilk: 0,
    totalAmount: 0,
    records: [],
  });
  await saveCustomers(customers);
  return customers;
}

export async function deleteCustomer(id: string): Promise<Customer[]> {
  let customers = await getCustomers();
  customers = customers.filter((c) => c.id !== id);
  await saveCustomers(customers);
  return customers;
}

export async function addMilkEntry(
  customerId: string,
  qty: number
): Promise<Customer[]> {
  const customers = await getCustomers();
  const customer = customers.find((c) => c.id === customerId);
  if (!customer) throw new Error("Customer not found");
  customer.totalMilk += qty;
  customer.totalAmount = customer.totalMilk * customer.rate;
  const today = new Date().toLocaleDateString("en-IN");
  customer.records.push({ date: today, qty });
  await saveCustomers(customers);
  return customers;
}

export async function customerLogin(
  name: string,
  password: string
): Promise<Customer | null> {
  const customers = await getCustomers();
  return customers.find((c) => c.name === name && c.password === password) || null;
}

export async function getCustomerById(id: string): Promise<Customer | null> {
  const customers = await getCustomers();
  return customers.find((c) => c.id === id) || null;
}

export async function clearCustomerRecords(id: string): Promise<Customer[]> {
  const customers = await getCustomers();
  const customer = customers.find((c) => c.id === id);
  if (customer) {
    customer.records = [];
    customer.totalMilk = 0;
    customer.totalAmount = 0;
  }
  await saveCustomers(customers);
  return customers;
}
