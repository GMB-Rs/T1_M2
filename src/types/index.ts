export interface FichaTreino {
    id: string;
    nome: string;
    descricao: string;
    grupoMuscular: string;
    createdAt: Date;
    userId: string;
}

export interface Exercicio {
    id: string;
    fichaId: string;
    nome: string;
    series: number;
    repeticoes: number;
    carga?: number;
    descanso: number;
    observacao?: string;
    ordem: number;
    createdAt: Date;
}

export interface TreinoRealizado {
    id: string;
    fichaId: string;
    fichaNome: string;
    dataRealizacao: Date;
    duracao: number;
    sensacao: string;
    observacoes: string;
    userId: string;
}

export interface User {
    uid: string;
    email: string;
    nome: string;
    dataNascimento: Date;
}

// Tipos de navegação
export type RootStackParamList = {
    Login: undefined;
    Register: undefined;
    Main: undefined;
    Fichas: undefined;
    Exercicios: { fichaId: string; fichaNome: string };
    Historico: undefined;
    Perfil: undefined;
};

export type TabParamList = {
    Fichas: undefined;
    Exercicios: { fichaId: string; fichaNome: string };
    TreinoRealizado: { fichaId?: string; fichaNome?: string }; // Adicione esta linha
};

// Para usar com useNavigation
declare global {
    namespace ReactNavigation {
        interface RootParamList extends RootStackParamList { }
    }
}