import {
  IonBadge,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToast,
  IonToolbar,
  RefresherEventDetail,
  useIonViewWillEnter,
} from '@ionic/react';
import { useCallback, useState } from 'react';
import {
  api,
  brl,
  CashBalance,
  FinanceSummary,
  Product,
  todayISO,
} from '../services/api';

const Dashboard: React.FC = () => {
  const [cash, setCash] = useState<CashBalance | null>(null);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const today = todayISO();
      const [cashData, summaryData, lowData] = await Promise.all([
        api.cashBalance(),
        api.financeSummary(today, today),
        api.lowStock(),
      ]);
      setCash(cashData);
      setSummary(summaryData);
      setLowStock(lowData);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useIonViewWillEnter(() => {
    load();
  });

  const refresh = async (event: CustomEvent<RefresherEventDetail>) => {
    await load();
    event.detail.complete();
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>SmartCaixa AI</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={refresh}>
          <IonRefresherContent />
        </IonRefresher>

        <IonCard color="primary">
          <IonCardHeader>
            <IonCardSubtitle>Saldo do caixa</IonCardSubtitle>
            <IonCardTitle>{cash ? brl(cash.balance) : '—'}</IonCardTitle>
          </IonCardHeader>
          {cash && (
            <IonCardContent>
              Inicial {brl(cash.initial_balance)} · Entradas {brl(cash.total_in)} ·
              Saídas {brl(cash.total_out)}
            </IonCardContent>
          )}
        </IonCard>

        <IonCard>
          <IonCardHeader>
            <IonCardSubtitle>Hoje</IonCardSubtitle>
            <IonCardTitle>
              {summary ? brl(summary.revenue) : '—'} vendidos
            </IonCardTitle>
          </IonCardHeader>
          {summary && (
            <IonCardContent>
              Lucro líquido: <strong>{brl(summary.net_profit)}</strong>
              {summary.revenue > 0 && <> · Margem {summary.margin_percent.toFixed(1)}%</>}
              <br />
              Custos {brl(summary.cogs)} · Despesas {brl(summary.expenses)}
            </IonCardContent>
          )}
        </IonCard>

        <IonList inset>
          <IonListHeader>
            <IonLabel>Reposição de estoque</IonLabel>
          </IonListHeader>
          {lowStock.length === 0 && (
            <IonItem lines="none">
              <IonLabel color="medium">Nenhum produto com estoque baixo 🎉</IonLabel>
            </IonItem>
          )}
          {lowStock.map((p) => (
            <IonItem key={p.id}>
              <IonLabel>
                <h2>{p.name}</h2>
                <p>SKU {p.sku} · mínimo {p.min_stock}</p>
              </IonLabel>
              <IonBadge color="danger" slot="end">
                {p.current_stock} un.
              </IonBadge>
            </IonItem>
          ))}
        </IonList>

        <IonToast
          isOpen={!!error}
          message={error}
          duration={4000}
          color="danger"
          onDidDismiss={() => setError('')}
        />
      </IonContent>
    </IonPage>
  );
};

export default Dashboard;
