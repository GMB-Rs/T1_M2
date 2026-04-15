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
    ScrollView,
    Dimensions
} from 'react-native';
import { collection, addDoc, query, where, getDocs, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import DateTimePicker from '@react-native-community/datetimepicker';

const { width } = Dimensions.get('window');

interface TreinoRealizado {
    id: string;
    fichaId: string;
    fichaNome: string;
    dataRealizacao: Date;
    duracao: number;
    sensacao: string;
    observacoes: string;
    userId: string;
}

const SENSACOES = ['Excelente', 'Muito Bom', 'Bom', 'Normal', 'Cansativo', 'Difícil'];

export const TreinoRealizadoScreen: React.FC = () => {
    const [treinos, setTreinos] = useState<TreinoRealizado[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [fichas, setFichas] = useState<any[]>([]);
    const [selectedFicha, setSelectedFicha] = useState('');
    const [dataTreino, setDataTreino] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [duracao, setDuracao] = useState('');
    const [sensacao, setSensacao] = useState('');
    const [observacoes, setObservacoes] = useState('');
    const { user } = useAuth();

    // States para modais de alerta
    const [errorModalVisible, setErrorModalVisible] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [confirmDeleteModalVisible, setConfirmDeleteModalVisible] = useState(false);
    const [treinoToDelete, setTreinoToDelete] = useState<string | null>(null);

    useEffect(() => {
        loadTreinos();
        loadFichas();
    }, []);

    const loadTreinos = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const q = query(
                collection(db, 'TreinosRealizados'),
                where('userId', '==', user.uid),
                orderBy('dataRealizacao', 'desc')
            );
            const querySnapshot = await getDocs(q);
            const treinosList: TreinoRealizado[] = [];
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                treinosList.push({
                    id: doc.id,
                    ...data,
                    dataRealizacao: data.dataRealizacao.toDate()
                } as TreinoRealizado);
            });
            setTreinos(treinosList);
        } catch (error) {
            setErrorMessage('Erro ao carregar histórico');
            setErrorModalVisible(true);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const loadFichas = async () => {
        if (!user) return;
        try {
            const q = query(collection(db, 'FichasDeTreino'), where('userId', '==', user.uid));
            const querySnapshot = await getDocs(q);
            const fichasList: any[] = [];
            querySnapshot.forEach((doc) => {
                fichasList.push({ id: doc.id, ...doc.data() });
            });
            setFichas(fichasList);
        } catch (error) {
            console.error(error);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        loadTreinos();
    };

    const confirmDelete = (id: string) => {
        setTreinoToDelete(id);
        setConfirmDeleteModalVisible(true);
    };

    const deleteTreino = async () => {
        if (!treinoToDelete) return;

        try {
            await deleteDoc(doc(db, 'TreinosRealizados', treinoToDelete));
            setConfirmDeleteModalVisible(false);
            setTreinoToDelete(null);
            loadTreinos();
        } catch (error) {
            setErrorMessage('Erro ao excluir registro');
            setErrorModalVisible(true);
        }
    };

    const registrarTreino = async () => {
        if (!selectedFicha || !duracao) {
            setErrorMessage('Selecione uma ficha e informe a duração');
            setErrorModalVisible(true);
            return;
        }

        const duracaoNum = parseInt(duracao);
        const fichaSelecionada = fichas.find(f => f.id === selectedFicha);

        setLoading(true);
        try {
            await addDoc(collection(db, 'TreinosRealizados'), {
                fichaId: selectedFicha,
                fichaNome: fichaSelecionada?.nome || '',
                dataRealizacao: dataTreino,
                duracao: duracaoNum,
                sensacao,
                observacoes,
                userId: user?.uid,
                createdAt: new Date()
            });

            setModalVisible(false);
            resetForm();
            loadTreinos();
        } catch (error) {
            setErrorMessage('Erro ao registrar treino');
            setErrorModalVisible(true);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setSelectedFicha('');
        setDataTreino(new Date());
        setDuracao('');
        setSensacao('');
        setObservacoes('');
    };

    const formatarData = (data: Date) => {
        return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    };

    const renderTreino = ({ item }: { item: TreinoRealizado }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View>
                    <Text style={styles.cardTitle}>{item.fichaNome}</Text>
                    <Text style={styles.cardSubtitle}>{formatarData(item.dataRealizacao)}</Text>
                </View>
                <TouchableOpacity onPress={() => confirmDelete(item.id)}>
                    <Text style={styles.destructiveText}>Excluir</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.badgeContainer}>
                <View style={styles.badge}>
                    <Text style={styles.badgeLabel}>Duração</Text>
                    <Text style={styles.badgeValue}>{item.duracao} min</Text>
                </View>
                {item.sensacao ? (
                    <View style={styles.badge}>
                        <Text style={styles.badgeLabel}>Sensação</Text>
                        <Text style={styles.badgeValue}>{item.sensacao}</Text>
                    </View>
                ) : null}
            </View>

            {item.observacoes ? (
                <View style={styles.cardFooter}>
                    <Text style={styles.footerLabel}>Anotações</Text>
                    <Text style={styles.footerText}>{item.observacoes}</Text>
                </View>
            ) : null}
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>Histórico</Text>
                    <Text style={styles.headerSubtitle}>
                        {treinos.length} {treinos.length === 1 ? 'treino registrado' : 'treinos registrados'}
                    </Text>
                </View>
                <TouchableOpacity style={styles.primaryButton} onPress={() => setModalVisible(true)}>
                    <Text style={styles.primaryButtonText}>Registrar</Text>
                </TouchableOpacity>
            </View>

            {loading && !refreshing ? (
                <View style={styles.center}>
                    <ActivityIndicator size="small" color="#0f172a" />
                </View>
            ) : (
                <FlatList
                    data={treinos}
                    keyExtractor={(item) => item.id}
                    renderItem={renderTreino}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0f172a" />
                    }
                    contentContainerStyle={treinos.length === 0 ? styles.emptyList : styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyStateTitle}>Nenhum treino</Text>
                            <Text style={styles.emptyStateDescription}>Seus treinos realizados aparecerão aqui.</Text>
                        </View>
                    }
                />
            )}

            {/* Modal de registro */}
            <Modal visible={modalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={styles.dialog}>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <View style={styles.dialogHeader}>
                                <Text style={styles.dialogTitle}>Registrar Treino</Text>
                                <Text style={styles.dialogDescription}>Registre o que você treinou hoje.</Text>
                            </View>

                            <View style={styles.dialogContent}>
                                <View style={styles.formGroup}>
                                    <Text style={styles.label}>Selecione a ficha *</Text>
                                    <View style={styles.selectGrid}>
                                        {fichas.map((ficha) => (
                                            <TouchableOpacity
                                                key={ficha.id}
                                                style={[styles.selectOption, selectedFicha === ficha.id && styles.selectOptionSelected]}
                                                onPress={() => setSelectedFicha(ficha.id)}
                                            >
                                                <Text style={[styles.selectOptionText, selectedFicha === ficha.id && styles.selectOptionTextSelected]}>
                                                    {ficha.nome}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>

                                <View style={styles.row}>
                                    <View style={[styles.formGroup, styles.half]}>
                                        <Text style={styles.label}>Data</Text>
                                        <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
                                            <Text style={styles.inputText}>{formatarData(dataTreino)}</Text>
                                        </TouchableOpacity>
                                    </View>
                                    <View style={[styles.formGroup, styles.half]}>
                                        <Text style={styles.label}>Duração (min)</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="45"
                                            value={duracao}
                                            onChangeText={setDuracao}
                                            keyboardType="numeric"
                                        />
                                    </View>
                                </View>

                                {showDatePicker && (
                                    <DateTimePicker
                                        value={dataTreino}
                                        mode="date"
                                        onChange={(e, date) => { setShowDatePicker(false); if (date) setDataTreino(date); }}
                                    />
                                )}

                                <View style={styles.formGroup}>
                                    <Text style={styles.label}>Como foi o treino?</Text>
                                    <View style={styles.toggleGroup}>
                                        {SENSACOES.map((s) => (
                                            <TouchableOpacity
                                                key={s}
                                                style={[styles.toggleItem, sensacao === s && styles.toggleItemSelected]}
                                                onPress={() => setSensacao(s)}
                                            >
                                                <Text style={[styles.toggleItemText, sensacao === s && styles.toggleItemTextSelected]}>
                                                    {s}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>

                                <View style={styles.formGroup}>
                                    <Text style={styles.label}>Observações</Text>
                                    <TextInput
                                        style={[styles.input, styles.textarea]}
                                        placeholder="Ex: Senti um pouco de dor no ombro..."
                                        value={observacoes}
                                        onChangeText={setObservacoes}
                                        multiline
                                    />
                                </View>
                            </View>

                            <View style={styles.dialogFooter}>
                                <TouchableOpacity style={styles.ghostButton} onPress={() => { setModalVisible(false); resetForm(); }}>
                                    <Text style={styles.ghostButtonText}>Cancelar</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.primaryButton} onPress={registrarTreino}>
                                    <Text style={styles.primaryButtonText}>Registrar</Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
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
                            <Text style={styles.dialogTitle}>Excluir registro?</Text>
                            <Text style={styles.dialogDescription}>
                                Esta ação não pode ser desfeita. O registro será removido permanentemente.
                            </Text>
                        </View>

                        <View style={styles.dialogFooter}>
                            <TouchableOpacity
                                style={styles.ghostButton}
                                onPress={() => {
                                    setConfirmDeleteModalVisible(false);
                                    setTreinoToDelete(null);
                                }}
                            >
                                <Text style={styles.ghostButtonText}>Cancelar</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.destructiveButton}
                                onPress={deleteTreino}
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
    container: { flex: 1, backgroundColor: '#fafafa' },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 48,
        paddingBottom: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },

    headerTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#0f172a',
        letterSpacing: -0.6
    },

    headerSubtitle: {
        fontSize: 14,
        color: '#64748b',
        marginTop: 2
    },

    primaryButton: {
        backgroundColor: '#0f172a',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 8,
    },

    primaryButtonText: {
        color: '#f8fafc',
        fontWeight: '500',
        fontSize: 14
    },

    destructiveButton: {
        backgroundColor: '#ef4444',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },

    destructiveButtonText: {
        color: '#ffffff',
        fontWeight: '500',
        fontSize: 14,
    },

    listContent: {
        padding: 16,
        paddingBottom: 40,
    },

    card: {
        backgroundColor: '#fff',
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
        padding: 16,
        paddingBottom: 12,
    },

    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0f172a'
    },

    cardSubtitle: {
        fontSize: 13,
        color: '#64748b'
    },

    destructiveText: {
        color: '#d31515ff',
        fontSize: 12,
        fontWeight: '500'
    },

    badgeContainer: {
        flexDirection: 'row',
        marginLeft: 12,
        marginBottom: 12,
    },

    badge: {
        backgroundColor: '#f8fafc',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginRight: 8
    },

    badgeLabel: {
        fontSize: 10,
        color: '#64748b',
        textTransform: 'uppercase'
    },

    badgeValue: {
        fontSize: 13,
        fontWeight: '600',
        color: '#0f172a'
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
        marginBottom: 4
    },

    footerText: {
        fontSize: 14,
        color: '#475569',
        lineHeight: 20
    },

    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.4)',
        justifyContent: 'center',
        padding: 16
    },

    dialog: {
        backgroundColor: '#fff',
        borderRadius: 10,
        maxHeight: '90%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },

    errorDialog: {
        borderTopWidth: 4,
        borderTopColor: '#d31515ff',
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
        textAlign: 'center',
        marginBottom: 8,
    },

    dialogDescription: {
        fontSize: 14,
        color: '#64748b',
        marginTop: 4,
        textAlign: 'center',
    },

    dialogContent: {
        padding: 20
    },

    formGroup: {
        marginBottom: 20
    },

    label: {
        fontSize: 14,
        fontWeight: '500',
        color: '#0f172a',
        marginBottom: 8
    },

    input: {
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 8,
        padding: 12,
        fontSize: 14,
        color: '#0f172a',
        backgroundColor: '#fff',
    },

    inputText: {
        fontSize: 14,
        color: '#0f172a'
    },

    textarea: {
        height: 80,
        textAlignVertical: 'top'
    },

    row: {
        flexDirection: 'row',
        gap: 12,
    },

    half: {
        flex: 1,
    },

    selectGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },

    selectOption: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginRight: 8,
        marginBottom: 8
    },

    selectOptionSelected: {
        backgroundColor: '#0f172a',
        borderColor: '#0f172a'
    },

    selectOptionText: {
        fontSize: 13,
        color: '#475569'
    },

    selectOptionTextSelected: {
        color: '#ffffff',
        fontWeight: '600'
    },

    toggleGroup: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },

    toggleItem: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginRight: 6,
        marginBottom: 6
    },

    toggleItemSelected: {
        backgroundColor: '#0f172a',
        borderColor: '#0f172a'
    },

    toggleItemText: {
        fontSize: 12,
        color: '#64748b'
    },

    toggleItemTextSelected: {
        color: '#fff'
    },

    dialogFooter: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        padding: 16,
        backgroundColor: '#f8fafc',
        borderBottomLeftRadius: 10,
        borderBottomRightRadius: 10,
        gap: 8,
    },

    ghostButton: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
    },

    ghostButtonText: {
        color: '#0f172a',
        fontWeight: '500'
    },

    emptyList: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40
    },

    emptyState: {
        alignItems: 'center'
    },

    emptyStateTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0f172a'
    },

    emptyStateDescription: {
        fontSize: 14,
        color: '#64748b',
        textAlign: 'center'
    },

    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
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