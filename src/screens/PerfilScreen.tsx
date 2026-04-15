import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    ScrollView
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

export const PerfilScreen: React.FC = () => {
    const { user, logout } = useAuth();
    const [userData, setUserData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadUserData();
    }, []);

    const loadUserData = async () => {
        if (!user) {
            setLoading(false);
            return;
        }

        try {
            const docRef = doc(db, 'Usuarios', user.uid);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                setUserData(docSnap.data());
            }
        } catch (error) {
            console.error(error);
            Alert.alert('Erro', 'Erro ao carregar dados do usuário');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (date: any) => {
        if (!date) return 'N/A';

        try {
            if (date.seconds) {
                return new Date(date.seconds * 1000).toLocaleDateString('pt-BR');
            }
            return new Date(date).toLocaleDateString('pt-BR');
        } catch {
            return 'N/A';
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Sair',
            'Deseja realmente sair do aplicativo?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Sair',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await logout();
                        } catch {
                            Alert.alert('Erro', 'Não foi possível sair');
                        }
                    }
                }
            ]
        );
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#0f172a" />
            </View>
        );
    }

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={{ paddingBottom: 40 }}
            showsVerticalScrollIndicator={false}
        >
            <View style={styles.profileCard}>
                <View style={styles.avatarContainer}>
                    <Text style={styles.avatar}>U</Text>
                </View>

                <Text style={styles.name}>
                    {userData?.nome || 'Usuário'}
                </Text>

                <Text style={styles.email}>
                    {user?.email || 'Sem email'}
                </Text>

                {userData?.dataNascimento && (
                    <Text style={styles.info}>
                        Nascimento: {formatDate(userData.dataNascimento)}
                    </Text>
                )}

                <Text style={styles.info}>
                    Membro desde: {formatDate(user?.metadata?.creationTime)}
                </Text>

                <TouchableOpacity
                    style={styles.logoutButton}
                    onPress={handleLogout}
                    activeOpacity={0.8}
                >
                    <Text style={styles.logoutButtonText}>
                        Sair do Aplicativo
                    </Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fafafa',
    },

    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },

    profileCard: {
        backgroundColor: '#fff',
        margin: 20,
        padding: 20,
        borderRadius: 12,
        alignItems: 'center',

        borderWidth: 1,
        borderColor: '#e2e8f0',

        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
    },

    avatarContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#0f172a',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20
    },

    avatar: {
        fontSize: 40,
        color: '#ffffff',
        fontWeight: '600'
    },

    name: {
        fontSize: 22,
        fontWeight: '700',
        color: '#0f172a',
        marginBottom: 4
    },

    email: {
        fontSize: 14,
        color: '#64748b',
        marginBottom: 16
    },

    info: {
        fontSize: 14,
        color: '#475569',
        marginTop: 8
    },

    statsTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0f172a',
        marginTop: 24,
        marginBottom: 12
    },

    logoutButton: {
        backgroundColor: '#ef4444',
        paddingVertical: 12,
        borderRadius: 8,
        marginTop: 24,
        width: '100%',
        alignItems: 'center'
    },

    logoutButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600'
    }
});