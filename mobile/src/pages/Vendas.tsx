import {
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonModal,
  IonNote,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToast,
  IonToolbar,
  RefresherEventDetail,
  useIonAlert,
  useIonViewWillEnter,
} from '@ionic/react';
import { add, trashOutline } from 'ionicons/icons';
import { useCallback, useState } from 'react';
import SettingsButton from '../components/SettingsButton';
import { api, brl, Product, Sale, todayISO } from '../services/api';
import { bustCache } from '../services/cache';

interface CartItem {
  product: Product;
  quantity: number;
}

const Vendas: React.FC = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [toast, setToast] = useState<{ message: string; color: string }>({
    message: '',
    color: 'success',
  });
  const [presentAlert] = useIonAlert();

  const load = useCallback(async () => {
    try {
      const today = todayISO();
      const [salesData, productsData] = await Promise.all([
        api.listSales(today, today),
        api.listProducts(),
      ]);
      setSales(salesData);
      setProducts(productsData);
    } catch (e) {
      setToast({ message: (e as Error).message, color: 'danger' });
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

  const totalToday = sales
    .filter((s) => s.status === 'COMPLETED')
    .reduce((sum, s) => sum + s.total, 0);

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.product.sale_price * item.quantity,
    0,
  );

  const addToCart = () => {
    const product = products.find((p) => p.id === selectedId);
    if (!product || quantity <= 0) return;
    setCart((prev) => [...prev, { product, quantity }]);
    setSelectedId(null);
    setQuantity(1);
  };

  const submitSale = async () => {
    try {
      const sale = await api.createSale(
        cart.map((item) => ({ product_id: item.product.id, quantity: item.quantity })),
      );
      setToast({
        message: `Venda #${sale.id} registrada: ${brl(sale.total)}`,
        color: 'success',
      });
      setCart([]);
      setModalOpen(false);
      load();
    } catch (e) {
      setToast({ message: (e as Error).message, color: 'danger' });
    }
  };

  const confirmCancel = (sale: Sale) => {
    presentAlert({
      header: `Cancelar venda #${sale.id}?`,
      message: 'Os itens voltam ao estoque e o valor é estornado do caixa.',
      buttons: [
        { text: 'Voltar', role: 'cancel' },
        {
          text: 'Cancelar venda',
          role: 'destructive',
          handler: async () => {
            try {
              await api.cancelSale(sale.id);
              setToast({ message: `Venda #${sale.id} cancelada.`, color: 'success' });
              load();
            } catch (e) {
              setToast({ message: (e as Error).message, color: 'danger' });
            }
          },
        },
      ],
    });
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Vendas</IonTitle>
          <SettingsButton />
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={refresh}>
          <IonRefresherContent />
        </IonRefresher>

        <IonList inset>
          <IonListHeader>
            <IonLabel>
              Hoje · <strong>{brl(totalToday)}</strong>
            </IonLabel>
          </IonListHeader>
          {sales.length === 0 && (
            <IonItem lines="none">
              <IonLabel color="medium">Nenhuma venda registrada hoje.</IonLabel>
            </IonItem>
          )}
          {sales.map((sale) => (
            <IonItem key={sale.id}>
              <IonLabel>
                <h2>
                  Venda #{sale.id} — {brl(sale.total)}
                </h2>
                <p>
                  {sale.items.reduce((sum, i) => sum + i.quantity, 0)} item(ns) ·{' '}
                  {new Date(sale.created_at).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </IonLabel>
              {sale.status === 'CANCELLED' ? (
                <IonBadge color="medium" slot="end">
                  Cancelada
                </IonBadge>
              ) : (
                <IonButton
                  fill="clear"
                  color="danger"
                  slot="end"
                  onClick={() => confirmCancel(sale)}
                >
                  Cancelar
                </IonButton>
              )}
            </IonItem>
          ))}
        </IonList>

        <IonFab vertical="bottom" horizontal="end" slot="fixed">
          <IonFabButton onClick={() => setModalOpen(true)}>
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>

        <IonModal isOpen={modalOpen} onDidDismiss={() => setModalOpen(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Nova venda</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setModalOpen(false)}>Fechar</IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent>
            <IonList inset>
              <IonItem>
                <IonSelect
                  label="Produto"
                  placeholder="Selecione"
                  value={selectedId}
                  onIonChange={(e) => setSelectedId(e.detail.value)}
                >
                  {products.map((p) => (
                    <IonSelectOption key={p.id} value={p.id}>
                      {p.name} ({brl(p.sale_price)} · {p.current_stock} em estoque)
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </IonItem>
              <IonItem>
                <IonInput
                  label="Quantidade"
                  type="number"
                  min={1}
                  value={quantity}
                  onIonInput={(e) => setQuantity(parseInt(e.detail.value ?? '1', 10) || 1)}
                />
              </IonItem>
              <IonItem lines="none">
                <IonButton expand="block" onClick={addToCart} disabled={!selectedId}>
                  Adicionar item
                </IonButton>
              </IonItem>
            </IonList>

            <IonList inset>
              <IonListHeader>
                <IonLabel>Itens da venda</IonLabel>
              </IonListHeader>
              {cart.map((item, index) => (
                <IonItem key={index}>
                  <IonLabel>
                    {item.quantity}x {item.product.name}
                  </IonLabel>
                  <IonNote slot="end">
                    {brl(item.product.sale_price * item.quantity)}
                  </IonNote>
                  <IonButton
                    fill="clear"
                    color="danger"
                    slot="end"
                    onClick={() =>
                      setCart((prev) => prev.filter((_, i) => i !== index))
                    }
                  >
                    <IonIcon icon={trashOutline} />
                  </IonButton>
                </IonItem>
              ))}
              <IonItem lines="none">
                <IonLabel>
                  <strong>Total: {brl(cartTotal)}</strong>
                </IonLabel>
              </IonItem>
            </IonList>

            <div className="ion-padding">
              <IonButton expand="block" onClick={submitSale} disabled={cart.length === 0}>
                Registrar venda
              </IonButton>
            </div>
          </IonContent>
        </IonModal>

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

export default Vendas;
