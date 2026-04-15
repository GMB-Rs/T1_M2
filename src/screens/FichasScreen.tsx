import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
    Modal,
    Alert,
    ActivityIndicator,
    RefreshControl,
    Dimensions
} from 'react-native';
import { collection, addDoc, query, where, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import { FichaTreino } from '../types';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { FichasStackParamList } from '../../App';

const { width } = Dimensions.get('window');

type FichasScreenNavigationProp = StackNavigationProp<FichasStackParamList, 'Fichas'>;

export const FichasScreen: React.FC = () => {
    const [fichas, setFichas] = useState<FichaTreino[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [selectedFicha, setSelectedFicha] = useState<FichaTreino | null>(null);
    const [nome, setNome] = useState('');
    const [descricao, setDescricao] = useState('');
    const [grupoMuscular, setGrupoMuscular] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // States para modais de alerta
    const [errorModalVisible, setErrorModalVisible] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [confirmDeleteModalVisible, setConfirmDeleteModalVisible] = useState(false);
    const [fichaToDelete, setFichaToDelete] = useState<string | null>(null);

    const { user } = useAuth();
    const navigation = useNavigation<FichasScreenNavigationProp>();

    useEffect(() => {
        loadFichas();
    }, []);

    const loadFichas = async () => {
        if (!user) return;

        setLoading(true);
        try {
            const q = query(collection(db, 'FichasDeTreino'), where('userId', '==', user.uid));
            const querySnapshot = await getDocs(q);
            const fichasList: FichaTreino[] = [];
            querySnapshot.forEach((doc) => {
                fichasList.push({ id: doc.id, ...doc.data() } as FichaTreino);
            });
            setFichas(fichasList);
        } catch (error) {
            setErrorMessage('Erro ao carregar fichas');
            setErrorModalVisible(true);
            console.error(error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        loadFichas();
    };

    const addFicha = async () => {
        if (!nome || !grupoMuscular) {
            setErrorMessage('Preencha nome e grupo muscular');
            setErrorModalVisible(true);
            return;
        }

        setLoading(true);
        try {
            await addDoc(collection(db, 'FichasDeTreino'), {
                nome,
                descricao,
                grupoMuscular,
                userId: user?.uid,
                createdAt: new Date()
            });

            setModalVisible(false);
            resetForm();
            loadFichas();
        } catch (error) {
            setErrorMessage('Erro ao adicionar ficha');
            setErrorModalVisible(true);
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const updateFicha = async () => {
        if (!selectedFicha || !nome || !grupoMuscular) {
            setErrorMessage('Preencha nome e grupo muscular');
            setErrorModalVisible(true);
            return;
        }

        setLoading(true);
        try {
            await updateDoc(doc(db, 'FichasDeTreino', selectedFicha.id), {
                nome,
                descricao,
                grupoMuscular
            });

            setEditModalVisible(false);
            resetForm();
            loadFichas();
        } catch (error) {
            setErrorMessage('Erro ao atualizar ficha');
            setErrorModalVisible(true);
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const confirmDelete = (id: string) => {
        setFichaToDelete(id);
        setConfirmDeleteModalVisible(true);
    };

    const deleteFicha = async () => {
        if (!fichaToDelete) return;

        setLoading(true);
        try {
            await deleteDoc(doc(db, 'FichasDeTreino', fichaToDelete));
            setConfirmDeleteModalVisible(false);
            setFichaToDelete(null);
            loadFichas();
        } catch (error) {
            setErrorMessage('Erro ao excluir ficha');
            setErrorModalVisible(true);
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setNome('');
        setDescricao('');
        setGrupoMuscular('');
        setSelectedFicha(null);
    };

    const openEditModal = (ficha: FichaTreino) => {
        setSelectedFicha(ficha);
        setNome(ficha.nome);
        setDescricao(ficha.descricao || '');
        setGrupoMuscular(ficha.grupoMuscular);
        setEditModalVisible(true);
    };

    const renderFicha = ({ item }: { item: FichaTreino }) => (
        <TouchableOpacity
            style={styles.card}
            activeOpacity={0.6}
            onPress={() => navigation.navigate('Exercicios', { fichaId: item.id, fichaNome: item.nome })}
        >
            <View style={styles.cardHeader}>
                <View style={styles.cardTitleContainer}>
                    <Text style={styles.cardTitle}>{item.nome}</Text>
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{item.grupoMuscular}</Text>
                    </View>
                </View>
                <View style={styles.cardActions}>
                    <TouchableOpacity
                        style={styles.outlineButton}
                        onPress={() => openEditModal(item)}
                    >
                        <Text style={styles.outlineButtonText}>Editar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.destructiveButtonOutline}
                        onPress={() => confirmDelete(item.id)}
                    >
                        <Text style={styles.destructiveButtonText}>Excluir</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {item.descricao ? (
                <View style={styles.cardContent}>
                    <Text style={styles.cardDescription}>{item.descricao}</Text>
                </View>
            ) : null}
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.title}>Fichas de Treino</Text>
                    <Text style={styles.subtitle}>
                        Gerencie seus treinos e rotinas.
                    </Text>
                </View>
                <TouchableOpacity style={styles.primaryButton} onPress={() => setModalVisible(true)}>
                    <Text style={styles.primaryButtonText}>+ Nova Ficha</Text>
                </TouchableOpacity>
            </View>

            {loading && !refreshing ? (
                <View style={styles.center}>
                    <ActivityIndicator size="small" color="#0f172a" />
                </View>
            ) : (
                <FlatList
                    data={fichas}
                    keyExtractor={(item) => item.id}
                    renderItem={renderFicha}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0f172a" />
                    }
                    contentContainerStyle={fichas.length === 0 ? styles.emptyList : styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyStateTitle}>Nenhuma ficha encontrada</Text>
                            <Text style={styles.emptyStateDescription}>
                                Você ainda não possui nenhuma ficha de treino. Comece criando uma agora mesmo.
                            </Text>
                        </View>
                    }
                />
            )}

            {/* Modal para criar ficha */}
            <Modal visible={modalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.dialog}>
                        <View style={styles.dialogHeader}>
                            <Text style={styles.dialogTitle}>Criar ficha de treino</Text>
                            <Text style={styles.dialogDescription}>
                                Preencha os detalhes para adicionar um novo treino à sua rotina.
                            </Text>
                        </View>

                        <View style={styles.dialogContent}>
                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Nome</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ex: Treino A - Superior"
                                    placeholderTextColor="#94a3b8"
                                    value={nome}
                                    onChangeText={setNome}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Grupo muscular</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ex: Peito, Costas, Ombro"
                                    placeholderTextColor="#94a3b8"
                                    value={grupoMuscular}
                                    onChangeText={setGrupoMuscular}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Descrição (Opcional)</Text>
                                <TextInput
                                    style={[styles.input, styles.textarea]}
                                    placeholder="Detalhes adicionais sobre o treino..."
                                    placeholderTextColor="#94a3b8"
                                    value={descricao}
                                    onChangeText={setDescricao}
                                    multiline
                                    numberOfLines={3}
                                    textAlignVertical="top"
                                />
                            </View>
                        </View>

                        <View style={styles.dialogFooter}>
                            <TouchableOpacity
                                style={styles.ghostButton}
                                onPress={() => {
                                    setModalVisible(false);
                                    resetForm();
                                }}
                            >
                                <Text style={styles.ghostButtonText}>Cancelar</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.primaryButton}
                                onPress={addFicha}
                            >
                                <Text style={styles.primaryButtonText}>Salvar ficha</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Modal para editar ficha */}
            <Modal visible={editModalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.dialog}>
                        <View style={styles.dialogHeader}>
                            <Text style={styles.dialogTitle}>Editar ficha</Text>
                            <Text style={styles.dialogDescription}>
                                Faça alterações nos detalhes da sua ficha de treino.
                            </Text>
                        </View>

                        <View style={styles.dialogContent}>
                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Nome</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ex: Treino A - Superior"
                                    placeholderTextColor="#94a3b8"
                                    value={nome}
                                    onChangeText={setNome}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Grupo muscular</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ex: Peito, Costas, Ombro"
                                    placeholderTextColor="#94a3b8"
                                    value={grupoMuscular}
                                    onChangeText={setGrupoMuscular}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Descrição (Opcional)</Text>
                                <TextInput
                                    style={[styles.input, styles.textarea]}
                                    placeholder="Detalhes adicionais sobre o treino..."
                                    placeholderTextColor="#94a3b8"
                                    value={descricao}
                                    onChangeText={setDescricao}
                                    multiline
                                    numberOfLines={3}
                                    textAlignVertical="top"
                                />
                            </View>
                        </View>

                        <View style={styles.dialogFooter}>
                            <TouchableOpacity
                                style={styles.ghostButton}
                                onPress={() => {
                                    setEditModalVisible(false);
                                    resetForm();
                                }}
                            >
                                <Text style={styles.ghostButtonText}>Cancelar</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.primaryButton}
                                onPress={updateFicha}
                            >
                                <Text style={styles.primaryButtonText}>Salvar alterações</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Modal de erro */}
            <Modal visible={errorModalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={[styles.dialog, styles.errorDialog]}>
                        <View style={styles.dialogHeader}>
                            <View style={styles.errorIconContainer}>
                                <Text style={styles.errorIcon}>⚠️</Text>
                            </View>
                            <Text style={styles.dialogTitle}>Erro</Text>
                            <Text style={styles.dialogDescription}>
                                {errorMessage}
                            </Text>
                        </View>

                        <View style={styles.dialogFooter}>
                            <TouchableOpacity
                                style={styles.primaryButton}
                                onPress={() => setErrorModalVisible(false)}
                            >
                                <Text style={styles.primaryButtonText}>OK</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Modal de confirmação de exclusão */}
            <Modal visible={confirmDeleteModalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={[styles.dialog, styles.warningDialog]}>
                        <View style={styles.dialogHeader}>
                            <View style={styles.warningIconContainer}>
                                <Text style={styles.warningIcon}>🗑️</Text>
                            </View>
                            <Text style={styles.dialogTitle}>Você tem certeza?</Text>
                            <Text style={styles.dialogDescription}>
                                Esta ação não pode ser desfeita. A ficha e seus exercícios serão excluídos permanentemente.
                            </Text>
                        </View>

                        <View style={styles.dialogFooter}>
                            <TouchableOpacity
                                style={styles.ghostButton}
                                onPress={() => {
                                    setConfirmDeleteModalVisible(false);
                                    setFichaToDelete(null);
                                }}
                            >
                                <Text style={styles.ghostButtonText}>Cancelar</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.destructiveButton}
                                onPress={deleteFicha}
                            >
                                <Text style={styles.destructiveButtonText}>Excluir</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fafafa',
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        paddingHorizontal: 20,
        paddingTop: 40,
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 2,
    },

    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#0f172a',
        letterSpacing: -0.6,
    },

    subtitle: {
        fontSize: 14,
        color: '#64748b',
        marginTop: 4,
    },

    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },

    listContent: {
        padding: 16,
        paddingBottom: 40,
    },

    emptyList: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },

    emptyState: {
        alignItems: 'center',
        padding: 32,
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 10,
        borderStyle: 'dashed',
    },

    emptyStateTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0f172a',
        marginBottom: 8,
    },

    emptyStateDescription: {
        fontSize: 14,
        color: '#64748b',
        textAlign: 'center',
        lineHeight: 20,
    },

    card: {
        backgroundColor: '#ffffff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginBottom: 12,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
    },

    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        padding: 16,
        paddingBottom: 12,
    },

    cardTitleContainer: {
        flex: 1,
        marginRight: 12,
    },

    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0f172a',
        marginBottom: 6,
        letterSpacing: -0.3,
    },

    badge: {
        backgroundColor: '#f8fafc',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        alignSelf: 'flex-start',
    },

    badgeText: {
        fontSize: 12,
        fontWeight: '500',
        color: '#475569',
    },

    cardContent: {
        paddingHorizontal: 16,
        paddingBottom: 16,
    },

    cardDescription: {
        fontSize: 14,
        color: '#64748b',
        lineHeight: 20,
    },

    cardActions: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 12,
    },

    primaryButton: {
        backgroundColor: '#0f172a',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },

    primaryButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#f8fafc',
    },

    outlineButton: {
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
    },

    outlineButtonText: {
        fontSize: 12,
        fontWeight: '500',
        color: '#0f172a',
    },

    destructiveButtonOutline: {
        borderWidth: 1,
        backgroundColor: '#d31515ff',
        borderColor: '#d31515ff',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
    },

    destructiveButtonText: {
        fontSize: 12,
        fontWeight: '500',
        color: '#ffffff',
    },

    destructiveButton: {
        backgroundColor: '#ef4444',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },

    ghostButton: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },

    ghostButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#0f172a',
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },

    dialog: {
        backgroundColor: '#ffffff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        width: '100%',
        maxWidth: 400,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },

    errorDialog: {
        borderTopWidth: 4,
        borderTopColor: '#ef4444',
        color: '#ffffff'
    },

    warningDialog: {
        borderTopWidth: 4,
        borderTopColor: '#f50b0bff',
    },

    dialogHeader: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
        alignItems: 'center',
    },

    dialogTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#0f172a',
        letterSpacing: -0.4,
        marginBottom: 8,
        textAlign: 'center',
    },

    dialogDescription: {
        fontSize: 14,
        color: '#64748b',
        lineHeight: 20,
        textAlign: 'center',
    },

    dialogContent: {
        padding: 20,
        gap: 16,
    },

    formGroup: {
        marginBottom: 16,
    },

    label: {
        fontSize: 14,
        fontWeight: '500',
        color: '#0f172a',
        marginBottom: 8,
    },

    input: {
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 12,
        fontSize: 14,
        color: '#0f172a',
        backgroundColor: '#ffffff',
    },

    textarea: {
        height: 80,
        textAlignVertical: 'top',
    },

    dialogFooter: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        padding: 16,
        backgroundColor: '#f8fafc',
        borderTopWidth: 1,
        borderTopColor: '#e2e8f0',
        borderBottomLeftRadius: 10,
        borderBottomRightRadius: 10,
        gap: 8,
    },

    errorIconContainer: {
        marginBottom: 12,
    },

    errorIcon: {
        fontSize: 48,
    },

    warningIconContainer: {
        marginBottom: 12,
    },

    warningIcon: {
        fontSize: 48,
    },
});