import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ActivityIndicator,
    Animated,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Pressable,
    StatusBar,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';

const tokens = {
    background: '#ffffff',
    backgroundMuted: '#f4f4f5',
    border: '#e4e4e7',
    borderInput: '#d4d4d8',
    borderFocused: '#18181b',
    borderError: '#ef4444',
    text: '#18181b',
    textMuted: '#71717a',
    textPlaceholder: '#a1a1aa',
    textInverse: '#ffffff',
    primary: '#18181b',
    radius: 8,
    radiusLg: 12,
};

interface InputFieldProps {
    label: string;
    value: string;
    onChangeText: (v: string) => void;
    placeholder?: string;
    secureTextEntry?: boolean;
    keyboardType?: any;
    autoCapitalize?: any;
    hasError?: boolean;
}

const InputField: React.FC<InputFieldProps> = ({
    label,
    value,
    onChangeText,
    placeholder,
    secureTextEntry,
    keyboardType,
    autoCapitalize = 'sentences',
    hasError,
}) => {
    const [focused, setFocused] = useState(false);
    const borderColor = hasError
        ? tokens.borderError
        : focused
            ? tokens.borderFocused
            : tokens.borderInput;

    return (
        <View style={s.fieldWrapper}>
            <Text style={s.label}>{label}</Text>
            <View style={[s.inputWrapper, { borderColor }]}>
                <TextInput
                    style={s.input}
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor={tokens.textPlaceholder}
                    secureTextEntry={secureTextEntry}
                    keyboardType={keyboardType}
                    autoCapitalize={autoCapitalize}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                />
            </View>
        </View>
    );
};

interface ButtonProps {
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
    children: string;
    variant?: 'primary' | 'outline';
}

const Button: React.FC<ButtonProps> = ({
    onPress,
    loading,
    disabled,
    children,
    variant = 'primary',
}) => {
    const scale = useRef(new Animated.Value(1)).current;
    const onPressIn = () =>
        Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 40 }).start();
    const onPressOut = () =>
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40 }).start();

    const isPrimary = variant === 'primary';

    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <Pressable
                onPress={onPress}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                disabled={disabled || loading}
                style={({ pressed }) => [
                    s.button,
                    isPrimary ? s.buttonPrimary : s.buttonOutline,
                    (disabled || loading) && s.buttonDisabled,
                    pressed && !isPrimary && { backgroundColor: tokens.backgroundMuted },
                ]}
            >
                {loading ? (
                    <ActivityIndicator color={isPrimary ? tokens.textInverse : tokens.text} size="small" />
                ) : (
                    <Text style={[s.buttonText, isPrimary ? s.buttonTextPrimary : s.buttonTextOutline]}>
                        {children}
                    </Text>
                )}
            </Pressable>
        </Animated.View>
    );
};

export const LoginScreen: React.FC = ({ navigation }: any) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<{ email?: boolean; password?: boolean }>({});
    const { login } = useAuth();

    const validate = () => {
        const e: typeof errors = {};
        if (!email) e.email = true;
        if (!password) e.password = true;
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleLogin = async () => {
        if (!validate()) return;
        setLoading(true);
        try {
            await login(email, password);
        } catch (error: any) {
            const map: Record<string, string> = {
                'auth/invalid-email': 'E-mail inválido.',
                'auth/user-not-found': 'Usuário não encontrado.',
                'auth/wrong-password': 'Senha incorreta.',
            };
            Alert.alert('Erro ao entrar', map[error.code] ?? 'Tente novamente mais tarde.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={s.root}>
            <StatusBar barStyle="dark-content" backgroundColor={tokens.background} />

            <KeyboardAvoidingView
                style={s.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={s.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Top brand strip */}
                    <View style={s.brandStrip}>
                        <View style={s.logoMark}>
                            <Text style={s.logoMarkText}>A</Text>
                        </View>
                        <Text style={s.brandName}>Academy</Text>
                    </View>

                    {/* Hero heading */}
                    <View style={s.hero}>
                        <Text style={s.heroTitle}>Bem-vindo de volta.</Text>
                        <Text style={s.heroSub}>Entre na sua conta para continuar</Text>
                    </View>

                    {/* Form */}
                    <View style={s.form}>
                        <InputField
                            label="E-mail"
                            value={email}
                            onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: false })); }}
                            placeholder="seu@email.com"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            hasError={errors.email}
                        />

                        <InputField
                            label="Senha"
                            value={password}
                            onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: false })); }}
                            placeholder="••••••••"
                            secureTextEntry
                            hasError={errors.password}
                        />

                        {(errors.email || errors.password) && (
                            <Text style={s.errorHint}>Preencha todos os campos.</Text>
                        )}
                    </View>

                    {/* Actions */}
                    <View style={s.actions}>
                        <Button onPress={handleLogin} loading={loading}>
                            Entrar
                        </Button>
                    </View>

                    {/* Footer */}
                    <View style={s.footer}>
                        <Text style={s.footerText}>Não tem conta? </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                            <Text style={s.footerLink}>Cadastre-se</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

const s = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: tokens.background,
    },
    flex: {
        flex: 1,
    },
    scroll: {
        flexGrow: 1,
        paddingHorizontal: 28,
        paddingTop: Platform.OS === 'ios' ? 72 : 52,
        paddingBottom: 40,
        justifyContent: 'center',
        gap: 32,
    },

    // Brand strip
    brandStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    logoMark: {
        width: 34,
        height: 34,
        borderRadius: 8,
        backgroundColor: tokens.text,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoMarkText: {
        fontSize: 16,
        fontWeight: '700',
        color: tokens.textInverse,
    },
    brandName: {
        fontSize: 18,
        fontWeight: '600',
        color: tokens.text,
        letterSpacing: -0.3,
    },

    // Hero
    hero: {
        gap: 6,
    },
    heroTitle: {
        fontSize: 32,
        fontWeight: '600',
        color: tokens.text,
        letterSpacing: -0.8,
        lineHeight: 38,
    },
    heroSub: {
        fontSize: 15,
        color: tokens.textMuted,
    },

    // Form
    form: {
        gap: 16,
    },
    fieldWrapper: {
        gap: 6,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: tokens.text,
    },
    inputWrapper: {
        borderWidth: 0.5,
        borderRadius: tokens.radius,
        paddingHorizontal: 12,
        backgroundColor: tokens.background,
    },
    input: {
        height: 46,
        fontSize: 15,
        color: tokens.text,
    },
    errorHint: {
        fontSize: 13,
        color: tokens.borderError,
        marginTop: -8,
    },
    forgotRow: {
        alignSelf: 'flex-end',
    },
    forgotText: {
        fontSize: 13,
        color: tokens.textMuted,
        textDecorationLine: 'underline',
    },

    // Actions
    actions: {
        gap: 12,
    },
    button: {
        height: 46,
        borderRadius: tokens.radius,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonPrimary: {
        backgroundColor: tokens.primary,
    },
    buttonOutline: {
        backgroundColor: tokens.background,
        borderWidth: 0.5,
        borderColor: tokens.border,
    },
    buttonDisabled: {
        opacity: 0.5,
    },
    buttonText: {
        fontSize: 15,
        fontWeight: '500',
    },
    buttonTextPrimary: {
        color: tokens.textInverse,
    },
    buttonTextOutline: {
        color: tokens.text,
    },

    // Divider
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    dividerLine: {
        flex: 1,
        height: 0.5,
        backgroundColor: tokens.border,
    },
    dividerLabel: {
        fontSize: 13,
        color: tokens.textMuted,
    },

    // Footer
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    footerText: {
        fontSize: 14,
        color: tokens.textMuted,
    },
    footerLink: {
        fontSize: 14,
        color: tokens.text,
        fontWeight: '500',
        textDecorationLine: 'underline',
    },
});