import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Modal,
    TextInput,
    ActivityIndicator,
    RefreshControl,
    Dimensions
} from 'react-native';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, updateDoc, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Exercicio } from '../types';
import { useRoute, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { FichasStackParamList } from '../../App';

const { width } = Dimensions.get('window');

type ExerciciosScreenNavigationProp = StackNavigationProp<FichasStackParamList, 'Exercicios'>;

export const ExerciciosScreen: React.FC = () => {
    const [exercicios, setExercicios] = useState<Exercicio[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [selectedExercicio, setSelectedExercicio] = useState<Exercicio | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // States para modais de alerta
    const [errorModalVisible, setErrorModalVisible] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [confirmDeleteModalVisible, setConfirmDeleteModalVisible] = useState(false);
    const [exercicioToDelete, setExercicioToDelete] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        nome: '',
        series: '',
        repeticoes: '',
        carga: '',
        descanso: '',
        observacao: ''
    });

    const route = useRoute();
    const navigation = useNavigation<ExerciciosScreenNavigationProp>();
    const { fichaId, fichaNome } = route.params as { fichaId: string; fichaNome: string };

    useEffect(() => {
        navigation.setOptions({ headerShown: false });
        loadExercicios();
    }, [fichaId]);

    const loadExercicios = async () => {
        setLoading(true);
        try {
            const q = query(
                collection(db, 'Exercicios'),
                where('fichaId', '==', fichaId),
                orderBy('ordem', 'asc')
            );
            const querySnapshot = await getDocs(q);
            const exerciciosList: Exercicio[] = [];
            querySnapshot.forEach((doc) => {
                exerciciosList.push({ id: doc.id, ...doc.data() } as Exercicio);
            });
            setExercicios(exerciciosList);
        } catch (error) {
            setErrorMessage('Erro ao carregar exercícios');
            setErrorModalVisible(true);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        loadExercicios();
    };

    const addExercicio = async () => {
        if (!formData.nome || !formData.series || !formData.repeticoes) {
            setErrorMessage('Preencha nome, séries e repetições');
            setErrorModalVisible(true);
            return;
        }

        setLoading(true);
        try {
            await addDoc(collection(db, 'Exercicios'), {
                fichaId: fichaId,
                nome: formData.nome,
                series: parseInt(formData.series),
                repeticoes: parseInt(formData.repeticoes),
                carga: formData.carga ? parseFloat(formData.carga) : null,
                descanso: formData.descanso ? parseInt(formData.descanso) : 60,
                observacao: formData.observacao,
                ordem: exercicios.length,
                createdAt: new Date()
            });

            setModalVisible(false);
            resetForm();
            loadExercicios();
        } catch (error) {
            setErrorMessage('Erro ao adicionar exercício');
            setErrorModalVisible(true);
        } finally {
            setLoading(false);
        }
    };

    const updateExercicio = async () => {
        if (!selectedExercicio || !formData.nome || !formData.series || !formData.repeticoes) {
            setErrorMessage('Preencha os campos obrigatórios');
            setErrorModalVisible(true);
            return;
        }

        setLoading(true);
        try {
            await updateDoc(doc(db, 'Exercicios', selectedExercicio.id), {
                nome: formData.nome,
                series: parseInt(formData.series),
                repeticoes: parseInt(formData.repeticoes),
                carga: formData.carga ? parseFloat(formData.carga) : null,
                descanso: formData.descanso ? parseInt(formData.descanso) : 60,
                observacao: formData.observacao
            });

            setEditModalVisible(false);
            resetForm();
            loadExercicios();
        } catch (error) {
            setErrorMessage('Erro ao atualizar exercício');
            setErrorModalVisible(true);
        } finally {
            setLoading(false);
        }
    };

    const confirmDelete = (id: string) => {
        setExercicioToDelete(id);
        setConfirmDeleteModalVisible(true);
    };

    const deleteExercicio = async () => {
        if (!exercicioToDelete) return;

        setLoading(true);
        try {
            await deleteDoc(doc(db, 'Exercicios', exercicioToDelete));
            setConfirmDeleteModalVisible(false);
            setExercicioToDelete(null);
            loadExercicios();
        } catch (error) {
            setErrorMessage('Erro ao excluir exercício');
            setErrorModalVisible(true);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            nome: '',
            series: '',
            repeticoes: '',
            carga: '',
            descanso: '',
            observacao: ''
        });
        setSelectedExercicio(null);
    };

    const openEditModal = (exercicio: Exercicio) => {
        setSelectedExercicio(exercicio);
        setFormData({
            nome: exercicio.nome,
            series: exercicio.series.toString(),
            repeticoes: exercicio.repeticoes.toString(),
            carga: exercicio.carga ? exercicio.carga.toString() : '',
            descanso: exercicio.descanso.toString(),
            observacao: exercicio.observacao || ''
        });
        setEditModalVisible(true);
    };

    const renderExercicio = ({ item, index }: { item: Exercicio; index: number }) => (
        <TouchableOpacity
            style={styles.card}
            activeOpacity={0.6}
            onPress={() => openEditModal(item)}
        >
            <View style={styles.cardHeader}>
                <View style={styles.cardTitleRow}>
                    <View style={styles.indexBadge}>
                        <Text style={styles.indexBadgeText}>{index + 1}</Text>
                    </View>
                    <Text style={styles.cardTitle}>{item.nome}</Text>
                </View>
                <TouchableOpacity
                    style={styles.destructiveButtonOutline}
                    onPress={() => confirmDelete(item.id)}
                >
                    <Text style={styles.destructiveButtonText}>Excluir</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Séries</Text>
                    <Text style={styles.statValue}>{item.series}</Text>
                </View>
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Reps</Text>
                    <Text style={styles.statValue}>{item.repeticoes}</Text>
                </View>
                {item.carga ? (
                    <View style={styles.statItem}>
                        <Text style={styles.statLabel}>Carga</Text>
                        <Text style={styles.statValue}>{item.carga} kg</Text>
                    </View>
                ) : null}
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Pausa</Text>
                    <Text style={styles.statValue}>{item.descanso}s</Text>
                </View>
            </View>

            {item.observacao ? (
                <View style={styles.cardFooter}>
                    <Text style={styles.footerLabel}>Observação</Text>
                    <Text style={styles.footerText}>{item.observacao}</Text>
                </View>
            ) : null}
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Text style={styles.title}>{fichaNome}</Text>
                    <Text style={styles.subtitle}>
                        {exercicios.length} {exercicios.length === 1 ? 'exercício' : 'exercícios'}
                    </Text>
                </View>
                <TouchableOpacity style={styles.primaryButton} onPress={() => setModalVisible(true)}>
                    <Text style={styles.primaryButtonText}>+ Exercício</Text>
                </TouchableOpacity>
            </View>

            {loading && !refreshing ? (
                <View style={styles.center}>
                    <ActivityIndicator size="small" color="#0f172a" />
                </View>
            ) : (
                <FlatList
                    data={exercicios}
                    keyExtractor={(item) => item.id}
                    renderItem={renderExercicio}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0f172a" />
                    }
                    contentContainerStyle={exercicios.length === 0 ? styles.emptyList : styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyStateTitle}>Nenhum exercício encontrado</Text>
                            <Text style={styles.emptyStateDescription}>
                                Você ainda não adicionou exercícios a esta ficha.
                            </Text>
                        </View>
                    }
                />
            )}

            {/* Modal de criar */}
            <Modal visible={modalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.dialog}>
                        <View style={styles.dialogHeader}>
                            <Text style={styles.dialogTitle}>Adicionar exercício</Text>
                            <Text style={styles.dialogDescription}>
                                Preencha os detalhes do novo exercício para esta ficha.
                            </Text>
                        </View>

                        <View style={styles.dialogContent}>
                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Nome do exercício</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ex: Supino reto"
                                    placeholderTextColor="#94a3b8"
                                    value={formData.nome}
                                    onChangeText={(text) => setFormData({ ...formData, nome: text })}
                                />
                            </View>

                            <View style={styles.row}>
                                <View style={[styles.formGroup, styles.half]}>
                                    <Text style={styles.label}>Séries</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="3"
                                        placeholderTextColor="#94a3b8"
                                        value={formData.series}
                                        onChangeText={(text) => setFormData({ ...formData, series: text })}
                                        keyboardType="numeric"
                                    />
                                </View>
                                <View style={[styles.formGroup, styles.half]}>
                                    <Text style={styles.label}>Repetições</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="12"
                                        placeholderTextColor="#94a3b8"
                                        value={formData.repeticoes}
                                        onChangeText={(text) => setFormData({ ...formData, repeticoes: text })}
                                        keyboardType="numeric"
                                    />
                                </View>
                            </View>

                            <View style={styles.row}>
                                <View style={[styles.formGroup, styles.half]}>
                                    <Text style={styles.label}>Carga (kg)</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="20"
                                        placeholderTextColor="#94a3b8"
                                        value={formData.carga}
                                        onChangeText={(text) => setFormData({ ...formData, carga: text })}
                                        keyboardType="numeric"
                                    />
                                </View>
                                <View style={[styles.formGroup, styles.half]}>
                                    <Text style={styles.label}>Descanso (s)</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="60"
                                        placeholderTextColor="#94a3b8"
                                        value={formData.descanso}
                                        onChangeText={(text) => setFormData({ ...formData, descanso: text })}
                                        keyboardType="numeric"
                                    />
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Observação (Opcional)</Text>
                                <TextInput
                                    style={[styles.input, styles.textarea]}
                                    placeholder="Dicas ou anotações..."
                                    placeholderTextColor="#94a3b8"
                                    value={formData.observacao}
                                    onChangeText={(text) => setFormData({ ...formData, observacao: text })}
                                    multiline
                                    numberOfLines={3}
                                    textAlignVertical="top"
                                />
                            </View>
                        </View>

                        <View style={styles.dialogFooter}>
                            <TouchableOpacity
                                style={styles.ghostButton}
                                onPress={() => { setModalVisible(false); resetForm(); }}
                            >
                                <Text style={styles.ghostButtonText}>Cancelar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.primaryButton}
                                onPress={addExercicio}
                            >
                                <Text style={styles.primaryButtonText}>Adicionar</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Modal de editar */}
            <Modal visible={editModalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.dialog}>
                        <View style={styles.dialogHeader}>
                            <Text style={styles.dialogTitle}>Editar exercício</Text>
                            <Text style={styles.dialogDescription}>
                                Altere as informações deste exercício.
                            </Text>
                        </View>

                        <View style={styles.dialogContent}>
                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Nome do exercício</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Ex: Supino reto"
                                    placeholderTextColor="#94a3b8"
                                    value={formData.nome}
                                    onChangeText={(text) => setFormData({ ...formData, nome: text })}
                                />
                            </View>

                            <View style={styles.row}>
                                <View style={[styles.formGroup, styles.half]}>
                                    <Text style={styles.label}>Séries</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="3"
                                        placeholderTextColor="#94a3b8"
                                        value={formData.series}
                                        onChangeText={(text) => setFormData({ ...formData, series: text })}
                                        keyboardType="numeric"
                                    />
                                </View>
                                <View style={[styles.formGroup, styles.half]}>
                                    <Text style={styles.label}>Repetições</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="12"
                                        placeholderTextColor="#94a3b8"
                                        value={formData.repeticoes}
                                        onChangeText={(text) => setFormData({ ...formData, repeticoes: text })}
                                        keyboardType="numeric"
                                    />
                                </View>
                            </View>

                            <View style={styles.row}>
                                <View style={[styles.formGroup, styles.half]}>
                                    <Text style={styles.label}>Carga (kg)</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="20"
                                        placeholderTextColor="#94a3b8"
                                        value={formData.carga}
                                        onChangeText={(text) => setFormData({ ...formData, carga: text })}
                                        keyboardType="numeric"
                                    />
                                </View>
                                <View style={[styles.formGroup, styles.half]}>
                                    <Text style={styles.label}>Descanso (s)</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="60"
                                        placeholderTextColor="#94a3b8"
                                        value={formData.descanso}
                                        onChangeText={(text) => setFormData({ ...formData, descanso: text })}
                                        keyboardType="numeric"
                                    />
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Observação (Opcional)</Text>
                                <TextInput
                                    style={[styles.input, styles.textarea]}
                                    placeholder="Dicas ou anotações..."
                                    placeholderTextColor="#94a3b8"
                                    value={formData.observacao}
                                    onChangeText={(text) => setFormData({ ...formData, observacao: text })}
                                    multiline
                                    numberOfLines={3}
                                    textAlignVertical="top"
                                />
                            </View>
                        </View>

                        <View style={styles.dialogFooter}>
                            <TouchableOpacity
                                style={styles.ghostButton}
                                onPress={() => { setEditModalVisible(false); resetForm(); }}
                            >
                                <Text style={styles.ghostButtonText}>Cancelar</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.primaryButton}
                                onPress={updateExercicio}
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
                                Este exercício será removido permanentemente desta ficha.
                            </Text>
                        </View>

                        <View style={styles.dialogFooter}>
                            <TouchableOpacity
                                style={styles.ghostButton}
                                onPress={() => {
                                    setConfirmDeleteModalVisible(false);
                                    setExercicioToDelete(null);
                                }}
                            >
                                <Text style={styles.ghostButtonText}>Cancelar</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.destructiveButton}
                                onPress={deleteExercicio}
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
        alignItems: 'flex-end',
        backgroundColor: '#ffffff',
        paddingHorizontal: 20,
        paddingTop: 48,
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
        shadowColor: '#000',
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 2,
    },

    headerLeft: {
        flex: 1,
    },

    backButton: {
        marginBottom: 12,
    },

    backButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#64748b',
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
        width: '100%',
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

    cardTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        paddingRight: 12,
    },

    indexBadge: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: '#0f172a',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },

    indexBadgeText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#ffffff',
    },

    cardTitle: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
        color: '#0f172a',
        letterSpacing: -0.3,
    },

    statsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
        padding: 12
    },

    statItem: {
        flex: 1,
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
    },

    statLabel: {
        fontSize: 11,
        fontWeight: '500',
        color: '#64748b',
        marginBottom: 2,
    },

    statValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#0f172a',
    },

    cardFooter: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
        paddingHorizontal: 16,
        paddingBottom: 16,
    },

    footerLabel: {
        fontSize: 12,
        fontWeight: '500',
        color: '#64748b',
        marginBottom: 4,
    },

    footerText: {
        fontSize: 14,
        color: '#475569',
        lineHeight: 20,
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

    destructiveButtonOutline: {
        backgroundColor: '#d31515ff',
        borderWidth: 1,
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
    },

    warningDialog: {
        borderTopWidth: 4,
        borderTopColor: '#d31515ff',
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

    row: {
        flexDirection: 'row',
        gap: 12,
    },

    half: {
        flex: 1,
        marginBottom: 0,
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