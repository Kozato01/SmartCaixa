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
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonModal,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonTitle,
  IonToast,
  IonToolbar,
  RefresherEventDetail,
  useIonAlert,
  useIonViewWillEnter,
} from '@ionic/react';
import { add } from 'ionicons/icons';
import { useCallback, useState } from 'react';
import { api, brl, Product, ProductInput } from '../services/api';

const emptyForm: ProductInput = {
  name: '',
  sku: '',
  category: '',
  cost_price: 0,
  sale_price: 0,
  current_stock: 0,
  min_stock: 0,
};

const Estoque: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductInput>(emptyForm);
  const [toast, setToast] = useState<{ message: string; color: string }>({
    message: '',
    color: 'success',
  });
  const [presentAlert] = useIonAlert();

  const load = useCallback(async () => {
    try {
      setProducts(await api.getStock());
    } catch (e) {
      setToast({ message: (e as Error).message, color: 'danger' });
    }
  }, []);

  useIonViewWillEnter(() => {
    load();
  });

  const refresh = async (event: CustomEvent<RefresherEventDetail>) => {
    await load();
    event.detail.complete();
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()),
  );

  const saveProduct = async () => {
    try {
      const product = await api.createProduct({
        ...form,
        category: form.category || undefined,
      });
      setToast({ message: `Produto ${product.name} cadastrado.`, color: 'success' });
      setForm(emptyForm);
      setModalOpen(false);
      load();
    } catch (e) {
      setToast({ message: (e as Error).message, color: 'danger' });
    }
  };

  const promptEntry = (product: Product) => {
    presentAlert({
      header: `Entrada — ${product.name}`,
      inputs: [{ name: 'qty', type: 'number', placeholder: 'Quantidade a adicionar' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: async (data) => {
            try {
              await api.stockEntry(product.id, parseInt(data.qty, 10));
              setToast({ message: 'Entrada registrada.', color: 'success' });
              load();
            } catch (e) {
              setToast({ message: (e as Error).message, color: 'danger' });
            }
          },
        },
      ],
    });
  };

  const promptAdjust = (product: Product) => {
    presentAlert({
      header: `Ajustar — ${product.name}`,
      message: `Estoque atual: ${product.current_stock}`,
      inputs: [{ name: 'qty', type: 'number', placeholder: 'Nova quantidade total' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: async (data) => {
            try {
              await api.stockAdjust(product.id, parseInt(data.qty, 10));
              setToast({ message: 'Estoque ajustado.', color: 'success' });
              load();
            } catch (e) {
              setToast({ message: (e as Error).message, color: 'danger' });
            }
          },
        },
      ],
    });
  };

  const confirmDelete = (product: Product) => {
    presentAlert({
      header: `Excluir ${product.name}?`,
      message: 'Esta ação não pode ser desfeita.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Excluir',
          role: 'destructive',
          handler: async () => {
            try {
              await api.deleteProduct(product.id);
              setToast({ message: 'Produto excluído.', color: 'success' });
              load();
            } catch (e) {
              setToast({ message: (e as Error).message, color: 'danger' });
            }
          },
        },
      ],
    });
  };

  const setField = (key: keyof ProductInput, value: string | null | undefined) => {
    const numeric: (keyof ProductInput)[] = [
      'cost_price',
      'sale_price',
      'current_stock',
      'min_stock',
    ];
    setForm((prev) => ({
      ...prev,
      [key]: numeric.includes(key) ? parseFloat(value ?? '0') || 0 : value ?? '',
    }));
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Estoque</IonTitle>
        </IonToolbar>
        <IonToolbar>
          <IonSearchbar
            placeholder="Buscar por nome ou SKU"
            value={search}
            onIonInput={(e) => setSearch(e.detail.value ?? '')}
          />
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={refresh}>
          <IonRefresherContent />
        </IonRefresher>

        <IonList inset>
          {filtered.length === 0 && (
            <IonItem lines="none">
              <IonLabel color="medium">Nenhum produto encontrado.</IonLabel>
            </IonItem>
          )}
          {filtered.map((p) => (
            <IonItemSliding key={p.id}>
              <IonItem>
                <IonLabel>
                  <h2>{p.name}</h2>
                  <p>
                    SKU {p.sku} · venda {brl(p.sale_price)} · custo {brl(p.cost_price)}
                  </p>
                </IonLabel>
                <IonBadge
                  slot="end"
                  color={p.current_stock <= p.min_stock ? 'danger' : 'success'}
                >
                  {p.current_stock} un.
                </IonBadge>
              </IonItem>
              <IonItemOptions side="end">
                <IonItemOption color="success" onClick={() => promptEntry(p)}>
                  Entrada
                </IonItemOption>
                <IonItemOption color="warning" onClick={() => promptAdjust(p)}>
                  Ajustar
                </IonItemOption>
                <IonItemOption color="danger" onClick={() => confirmDelete(p)}>
                  Excluir
                </IonItemOption>
              </IonItemOptions>
            </IonItemSliding>
          ))}
        </IonList>
        <p className="ion-text-center ion-padding-bottom">
          <small>Arraste um produto para a esquerda para entrada, ajuste ou exclusão.</small>
        </p>

        <IonFab vertical="bottom" horizontal="end" slot="fixed">
          <IonFabButton onClick={() => setModalOpen(true)}>
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>

        <IonModal isOpen={modalOpen} onDidDismiss={() => setModalOpen(false)}>
          <IonHeader>
            <IonToolbar>
              <IonTitle>Novo produto</IonTitle>
              <IonButtons slot="end">
                <IonButton onClick={() => setModalOpen(false)}>Fechar</IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent>
            <IonList inset>
              <IonItem>
                <IonInput
                  label="Nome*"
                  placeholder="Camiseta Básica"
                  value={form.name}
                  onIonInput={(e) => setField('name', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="SKU*"
                  placeholder="CAM001"
                  value={form.sku}
                  onIonInput={(e) => setField('sku', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Categoria"
                  placeholder="Roupas"
                  value={form.category}
                  onIonInput={(e) => setField('category', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Preço de compra (R$)*"
                  type="number"
                  value={form.cost_price}
                  onIonInput={(e) => setField('cost_price', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Preço de venda (R$)*"
                  type="number"
                  value={form.sale_price}
                  onIonInput={(e) => setField('sale_price', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Estoque inicial"
                  type="number"
                  value={form.current_stock}
                  onIonInput={(e) => setField('current_stock', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Estoque mínimo"
                  type="number"
                  value={form.min_stock}
                  onIonInput={(e) => setField('min_stock', e.detail.value)}
                />
              </IonItem>
            </IonList>
            <div className="ion-padding">
              <IonButton
                expand="block"
                onClick={saveProduct}
                disabled={!form.name || !form.sku}
              >
                Cadastrar produto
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

export default Estoque;
