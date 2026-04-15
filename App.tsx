import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { LoginScreen } from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { FichasScreen } from './src/screens/FichasScreen';
import { ExerciciosScreen } from './src/screens/ExerciciosScreen';
import { PerfilScreen } from './src/screens/PerfilScreen';
import { TreinoRealizadoScreen } from './src/screens/TreinoRealizadoScreen';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

// ✅ ICONS EXPO
import { MaterialIcons } from '@expo/vector-icons';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

export type TabParamList = {
  FichasStack: undefined;
  Historico: undefined;
  Perfil: undefined;
};

export type FichasStackParamList = {
  Fichas: undefined;
  Exercicios: { fichaId: string; fichaNome: string };
};

const FichasStack = createStackNavigator<FichasStackParamList>();

function FichasNavigator() {
  return (
    <FichasStack.Navigator>
      <FichasStack.Screen
        name="Fichas"
        component={FichasScreen}
        options={{ headerShown: false }}
      />
      <FichasStack.Screen
        name="Exercicios"
        component={ExerciciosScreen}
        options={{ headerShown: true }}
      />
    </FichasStack.Navigator>
  );
}

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let iconName: keyof typeof MaterialIcons.glyphMap;

          if (route.name === 'FichasStack') {
            iconName = 'fitness-center';
          } else if (route.name === 'Historico') {
            iconName = 'history';
          } else {
            iconName = 'person';
          }

          return <MaterialIcons name={iconName} size={size} color={color} />;
        }
      })}
    >
      <Tab.Screen
        name="FichasStack"
        component={FichasNavigator}
        options={{ headerShown: false, title: 'Fichas' }}
      />
      <Tab.Screen
        name="Historico"
        component={TreinoRealizadoScreen}
        options={{ headerShown: false, title: 'Histórico' }}
      />
      <Tab.Screen name="Perfil" component={PerfilScreen} />
    </Tab.Navigator>
  );
}

function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  return (
    <Stack.Navigator>
      {!user ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
        </>
      ) : (
        <Stack.Screen name="Main" component={TabNavigator} options={{ headerShown: false }} />
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar hidden />
      <AuthProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}