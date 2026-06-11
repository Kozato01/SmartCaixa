import {
  IonBadge,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToast,
  IonToolbar,
  RefresherEventDetail,
  useIonRouter,
  useIonViewWillEnter,
} from '@ionic/react';
import { chatbubbleEllipsesOutline, chevronForwardOutline } from 'ionicons/icons';
import SettingsButton from '../components/SettingsButton';
import { useCallback, useState } from 'react';
import {
  api,
  brl,
  CashBalance,
  FinanceSummary,
  Product,
  todayISO,
} from '../services/api';
import { bustCache } from '../services/cache';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const [cash, setCash] = useState<CashBalance | null>(null);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [error, setError] = useState('');
  const router = useIonRouter();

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
    bustCache();
    await load();
    event.detail.complete();
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>
            <div className="brand-title">
              <img src="/logo.svg" alt="" className="brand-logo" />
              <span>SmartCaixa</span>
            </div>
          </IonTitle>
          <SettingsButton />
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={refresh}>
          <IonRefresherContent />
        </IonRefresher>

        <div className="greeting">
          <h1>Olá! 👋</h1>
          <p>Veja como está sua loja hoje.</p>
        </div>

        <div className="hero-card">
          <div className="hero-label">Dinheiro no caixa</div>
          <div className="hero-value">{cash ? brl(cash.balance) : '—'}</div>
          {cash && (
            <div className="hero-meta">
              <span>↑ Entradas {brl(cash.total_in)}</span>
              <span>↓ Saídas {brl(cash.total_out)}</span>
            </div>
          )}
        </div>

        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-label">Vendido hoje</div>
            <div className="stat-value">{summary ? brl(summary.revenue) : '—'}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Lucro hoje</div>
            <div
              className={`stat-value ${
                summary && summary.net_profit < 0 ? 'negative' : 'positive'
              }`}
            >
              {summary ? brl(summary.net_profit) : '—'}
            </div>
            {summary && summary.revenue > 0 && (
              <div className="stat-extra">
                margem {summary.margin_percent.toFixed(1)}%
              </div>
            )}
          </div>
        </div>

        <div className="assistant-card" onClick={() => router.push('/chat')}>
          <div className="assistant-icon-circle">
            <IonIcon icon={chatbubbleEllipsesOutline} />
          </div>
          <div className="assistant-card-text">
            <h2>Fale com o Assistente</h2>
            <p>Diga “vendi 2 camisetas” ou mande uma foto dos produtos.</p>
          </div>
          <IonIcon icon={chevronForwardOutline} className="assistant-card-arrow" />
        </div>

        <div className="section-title">Reposição de estoque</div>
        <IonList inset>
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
