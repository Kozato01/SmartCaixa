import {
  IonAlert,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonPage,
  IonTitle,
  IonToast,
  IonToolbar,
  useIonViewWillEnter,
} from '@ionic/react';
import { trashOutline, walletOutline } from 'ionicons/icons';
import { useCallback, useState } from 'react';
import { api, brl, CashBalance } from '../services/api';
import './Ajustes.css';

const Ajustes: React.FC = () => {
  const [cash, setCash] = useState<CashBalance | null>(null);
  const [saldoInput, setSaldoInput] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; color: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setCash(await api.cashBalance());
    } catch (e) {
      setToast({ message: (e as Error).message, color: 'danger' });
    }
  }, []);

  useIonViewWillEnter(() => {
    load();
  });

  const salvarSaldo = async () => {
    const valor = parseFloat(saldoInput.replace(',', '.'));
    if (isNaN(valor) || valor < 0) {
      setToast({ message: 'Digite um valor válido, ex.: 150,00', color: 'warning' });
      return;
    }
    setBusy(true);
    try {
      const novo = await api.setInitialBalance(valor, true);
      setCash(novo);
      setSaldoInput('');
      setToast({ message: 'Saldo inicial salvo! ✅', color: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, color: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const zerarTudo = async () => {
    setBusy(true);
    try {
      const result = await api.resetAllData();
      setCash(result.cash);
      setToast({ message: 'Tudo apagado. Sua loja começou do zero.', color: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, color: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/dashboard" text="Voltar" />
          </IonButtons>
          <IonTitle>Ajustes</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="settings-card">
          <div className="settings-card-header">
            <div className="settings-icon-circle">
              <IonIcon icon={walletOutline} />
            </div>
            <div>
              <h2>Saldo inicial do caixa</h2>
              <p>O dinheiro que você tinha quando começou a usar o app.</p>
            </div>
          </div>
          <div className="settings-current">
            Saldo inicial atual:{' '}
            <strong>{cash ? brl(cash.initial_balance) : '—'}</strong>
          </div>
          <IonInput
            className="settings-input"
            type="number"
            inputmode="decimal"
            placeholder="Ex.: 150,00"
            value={saldoInput}
            onIonInput={(e) => setSaldoInput(e.detail.value ?? '')}
            label="Novo saldo inicial (R$)"
            labelPlacement="stacked"
            fill="outline"
          />
          <IonButton expand="block" onClick={salvarSaldo} disabled={busy}>
            Salvar saldo inicial
          </IonButton>
        </div>

        <div className="settings-card danger">
          <div className="settings-card-header">
            <div className="settings-icon-circle danger">
              <IonIcon icon={trashOutline} />
            </div>
            <div>
              <h2>Começar do zero</h2>
              <p>
                Apaga <strong>tudo</strong>: produtos, vendas, estoque, despesas e
                caixa. Não dá para desfazer.
              </p>
            </div>
          </div>
          <IonButton
            expand="block"
            color="danger"
            onClick={() => setConfirmOpen(true)}
            disabled={busy}
          >
            Apagar todos os dados
          </IonButton>
        </div>

        <IonAlert
          isOpen={confirmOpen}
          onDidDismiss={() => setConfirmOpen(false)}
          header="Apagar tudo?"
          message="Todos os produtos, vendas e o caixa serão apagados para sempre. Tem certeza?"
          buttons={[
            { text: 'Cancelar', role: 'cancel' },
            {
              text: 'Sim, apagar tudo',
              role: 'destructive',
              handler: () => {
                zerarTudo();
              },
            },
          ]}
        />

        <IonToast
          isOpen={!!toast}
          message={toast?.message}
          color={toast?.color}
          duration={3500}
          onDidDismiss={() => setToast(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default Ajustes;
