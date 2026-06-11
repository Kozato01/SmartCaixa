import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToast,
  IonToolbar,
  RefresherEventDetail,
  useIonViewWillEnter,
} from '@ionic/react';
import { useCallback, useEffect, useState } from 'react';
import SettingsButton from '../components/SettingsButton';
import {
  api,
  brl,
  daysAgoISO,
  Expense,
  FinanceSummary,
  todayISO,
} from '../services/api';
import { bustCache } from '../services/cache';

type Period = 'today' | 'week' | 'month';

const periodStart: Record<Period, () => string> = {
  today: todayISO,
  week: () => daysAgoISO(7),
  month: () => daysAgoISO(30),
};

const Financeiro: React.FC = () => {
  const [period, setPeriod] = useState<Period>('today');
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [toast, setToast] = useState<{ message: string; color: string }>({
    message: '',
    color: 'success',
  });

  const load = useCallback(async () => {
    try {
      const start = periodStart[period]();
      const end = todayISO();
      const [summaryData, expensesData] = await Promise.all([
        api.financeSummary(start, end),
        api.listExpenses(start, end),
      ]);
      setSummary(summaryData);
      setExpenses(expensesData);
    } catch (e) {
      setToast({ message: (e as Error).message, color: 'danger' });
    }
  }, [period]);

  useIonViewWillEnter(() => {
    load();
  });

  useEffect(() => {
    load();
  }, [load]);

  const refresh = async (event: CustomEvent<RefresherEventDetail>) => {
    bustCache();
    await load();
    event.detail.complete();
  };

  const submitExpense = async () => {
    try {
      await api.createExpense(
        description,
        parseFloat(amount.replace(',', '.')),
        category || undefined,
      );
      setToast({ message: 'Despesa registrada.', color: 'success' });
      setDescription('');
      setAmount('');
      setCategory('');
      load();
    } catch (e) {
      setToast({ message: (e as Error).message, color: 'danger' });
    }
  };

  const downloadCsv = (kind: 'products' | 'sales' | 'expenses' | 'cash') => {
    window.open(api.csvUrl(kind), '_blank');
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Financeiro</IonTitle>
          <SettingsButton />
        </IonToolbar>
        <IonToolbar>
          <IonSegment
            value={period}
            onIonChange={(e) => setPeriod(e.detail.value as Period)}
          >
            <IonSegmentButton value="today">
              <IonLabel>Hoje</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="week">
              <IonLabel>7 dias</IonLabel>
            </IonSegmentButton>
            <IonSegmentButton value="month">
              <IonLabel>30 dias</IonLabel>
            </IonSegmentButton>
          </IonSegment>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={refresh}>
          <IonRefresherContent />
        </IonRefresher>

        <IonCard>
          <IonCardHeader>
            <IonCardSubtitle>Resultado do período</IonCardSubtitle>
            <IonCardTitle>{summary ? brl(summary.net_profit) : '—'}</IonCardTitle>
          </IonCardHeader>
          {summary && (
            <IonCardContent>
              Receita {brl(summary.revenue)} · Custos {brl(summary.cogs)}
              <br />
              Lucro bruto {brl(summary.gross_profit)} · Despesas {brl(summary.expenses)}
              {summary.revenue > 0 && (
                <>
                  <br />
                  Margem líquida: {summary.margin_percent.toFixed(1)}%
                </>
              )}
            </IonCardContent>
          )}
        </IonCard>

        <IonList inset>
          <IonListHeader>
            <IonLabel>Registrar despesa</IonLabel>
          </IonListHeader>
          <IonItem>
            <IonInput
              label="Descrição"
              placeholder="Frete das camisetas"
              value={description}
              onIonInput={(e) => setDescription(e.detail.value ?? '')}
            />
          </IonItem>
          <IonItem>
            <IonInput
              label="Valor (R$)"
              type="number"
              placeholder="50,00"
              value={amount}
              onIonInput={(e) => setAmount(e.detail.value ?? '')}
            />
          </IonItem>
          <IonItem>
            <IonInput
              label="Categoria"
              placeholder="Transporte"
              value={category}
              onIonInput={(e) => setCategory(e.detail.value ?? '')}
            />
          </IonItem>
          <IonItem lines="none">
            <IonButton
              expand="block"
              onClick={submitExpense}
              disabled={!description || !amount}
            >
              Registrar
            </IonButton>
          </IonItem>
        </IonList>

        <IonList inset>
          <IonListHeader>
            <IonLabel>Despesas do período</IonLabel>
          </IonListHeader>
          {expenses.length === 0 && (
            <IonItem lines="none">
              <IonLabel color="medium">Nenhuma despesa no período.</IonLabel>
            </IonItem>
          )}
          {expenses.map((e) => (
            <IonItem key={e.id}>
              <IonLabel>
                <h2>{e.description}</h2>
                <p>
                  {e.category ?? 'Sem categoria'} ·{' '}
                  {new Date(e.created_at).toLocaleDateString('pt-BR')}
                </p>
              </IonLabel>
              <IonNote slot="end" color="danger">
                -{brl(e.amount)}
              </IonNote>
            </IonItem>
          ))}
        </IonList>

        <IonList inset>
          <IonListHeader>
            <IonLabel>Exportar relatórios (CSV)</IonLabel>
          </IonListHeader>
          <IonItem lines="none">
            <IonButton onClick={() => downloadCsv('products')}>Produtos</IonButton>
            <IonButton onClick={() => downloadCsv('sales')}>Vendas</IonButton>
            <IonButton onClick={() => downloadCsv('expenses')}>Despesas</IonButton>
            <IonButton onClick={() => downloadCsv('cash')}>Caixa</IonButton>
          </IonItem>
        </IonList>

        <IonToast
          isOpen={!!toast.message}
          message={toast.message}
          color={toast.color}
          duration={3500}
          onDidDismiss={() => setToast({ message: '', color: 'success' })}
        />
      </IonContent>
    </IonPage>
  );
};

export default Financeiro;
