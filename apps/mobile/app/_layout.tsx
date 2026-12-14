import { Stack } from 'expo-router';

export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#090D17' } }}>
    <Stack.Screen name="index" />
  </Stack>;
}
