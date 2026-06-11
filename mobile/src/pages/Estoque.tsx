import {
  IonActionSheet,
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
  IonModal,
  IonNote,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToast,
  IonToolbar,
  RefresherEventDetail,
  useIonAlert,
  useIonViewWillEnter,
} from '@ionic/react';
import {
  add,
  addCircleOutline,
  alertCircleOutline,
  createOutline,
  cubeOutline,
  gridOutline,
  listOutline,
  trashOutline,
} from 'ionicons/icons';
import { useCallback, useState } from 'react';
import SettingsButton from '../components/SettingsButton';
import { api, brl, Product, ProductInput } from '../services/api';
import { bustCache } from '../services/cache';
import './Estoque.css';

const emptyForm: ProductInput = {
  name: '',
  sku: '',
  category: '',
  cost_price: 0,
  sale_price: 0,
  current_stock: 0,
  min_stock: 0,
};

type Filter = 'all' | 'low';
type View = 'cards' | 'compact';

const Estoque: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [view, setView] = useState<View>(
    () => (localStorage.getItem('estoque-view') as View) ?? 'cards',
  );
  const [sheetProduct, setSheetProduct] = useState<Product | null>(null);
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
    bustCache();
    await load();
    event.detail.complete();
  };

  const isLow = (p: Product) => p.current_stock <= p.min_stock;
  const lowCount = products.filter(isLow).length;

  const toggleView = () => {
    const next: View = view === 'cards' ? 'compact' : 'cards';
    setView(next);
    localStorage.setItem('estoque-view', next);
  };

  const filtered = products
    .filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase()),
    )
    .filter((p) => (filter === 'low' ? isLow(p) : true));

  const saveProduct = async () => {
    try {
      const product = await api.createProduct({
        ...form,
        category: form.category || undefined,
      });
      setToast({
        message: `${product.name} cadastrado com sucesso! ✅`,
        color: 'success',
      });
      setForm(emptyForm);
      setModalOpen(false);
      load();
    } catch (e) {
      setToast({ message: (e as Error).message, color: 'danger' });
    }
  };

  const promptEntry = (product: Product) => {
    presentAlert({
      header: 'Chegou mercadoria?',
      subHeader: product.name,
      message: 'Informe quantas unidades chegaram para somar ao estoque.',
      inputs: [{ name: 'qty', type: 'number', placeholder: 'Ex.: 20' }],
      buttons: [
        { text: 'Voltar', role: 'cancel' },
        {
          text: 'Adicionar',
          handler: async (data) => {
            try {
              await api.stockEntry(product.id, parseInt(data.qty, 10));
              setToast({
                message: `Estoque de ${product.name} atualizado! ✅`,
                color: 'success',
              });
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
      header: 'Corrigir estoque',
      subHeader: product.name,
      message: `Hoje o sistema mostra ${product.current_stock} unidades. Conte na prateleira e digite o número certo.`,
      inputs: [{ name: 'qty', type: 'number', placeholder: 'Quantidade real' }],
      buttons: [
        { text: 'Voltar', role: 'cancel' },
        {
          text: 'Corrigir',
          handler: async (data) => {
            try {
              await api.stockAdjust(product.id, parseInt(data.qty, 10));
              setToast({ message: 'Estoque corrigido! ✅', color: 'success' });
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
        { text: 'Voltar', role: 'cancel' },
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
        <IonToolbar>
          <IonTitle>Estoque</IonTitle>
          <IonButtons slot="end">
            <IonButton
              onClick={toggleView}
              aria-label={view === 'cards' ? 'Ver lista compacta' : 'Ver cartões'}
            >
              <IonIcon
                slot="icon-only"
                icon={view === 'cards' ? listOutline : gridOutline}
              />
            </IonButton>
          </IonButtons>
          <SettingsButton />
        </IonToolbar>
        <IonToolbar>
          <IonSearchbar
            placeholder="Buscar produto"
            value={search}
            onIonInput={(e) => setSearch(e.detail.value ?? '')}
          />
        </IonToolbar>
        {products.length > 0 && (
          <IonToolbar>
            <IonSegment
              value={filter}
              onIonChange={(e) => setFilter((e.detail.value as Filter) ?? 'all')}
            >
              <IonSegmentButton value="all">
                <IonLabel>Todos ({products.length})</IonLabel>
              </IonSegmentButton>
              <IonSegmentButton value="low">
                <IonLabel>
                  Precisa repor {lowCount > 0 ? `(${lowCount})` : '(0)'}
                </IonLabel>
              </IonSegmentButton>
            </IonSegment>
          </IonToolbar>
        )}
      </IonHeader>
      <IonContent>
        <IonRefresher slot="fixed" onIonRefresh={refresh}>
          <IonRefresherContent />
        </IonRefresher>

        {products.length === 0 && (
          <div className="empty-state">
            <IonIcon icon={cubeOutline} />
            <h2>Sua loja ainda não tem produtos</h2>
            <p>Cadastre o primeiro produto para começar a vender.</p>
            <IonButton size="large" onClick={() => setModalOpen(true)}>
              <IonIcon slot="start" icon={add} />
              Cadastrar meu primeiro produto
            </IonButton>
          </div>
        )}

        {products.length > 0 && filtered.length === 0 && filter === 'low' && (
          <div className="empty-state">
            <h2>Nada para repor 🎉</h2>
            <p>Todos os produtos estão acima do estoque mínimo.</p>
          </div>
        )}

        {products.length > 0 && filtered.length === 0 && filter === 'all' && (
          <div className="empty-state">
            <p>Nenhum produto encontrado na busca.</p>
          </div>
        )}

        {view === 'compact' && filtered.length > 0 && (
          <div className="compact-list">
            {filtered.map((p) => (
              <button
                type="button"
                className="compact-row"
                key={p.id}
                onClick={() => setSheetProduct(p)}
              >
                <span className={`compact-dot ${isLow(p) ? 'low' : 'ok'}`} />
                <span className="compact-info">
                  <strong>{p.name}</strong>
                  <small>
                    {p.sku} · venda {brl(p.sale_price)}
                  </small>
                </span>
                <span className={`compact-qty ${isLow(p) ? 'low' : 'ok'}`}>
                  {p.current_stock} un.
                </span>
              </button>
            ))}
            <p className="compact-hint">Toque em um produto para ver as ações.</p>
          </div>
        )}

        {view === 'cards' && filtered.map((p) => (
          <div className="product-card" key={p.id}>
            <div className="product-row">
              <div className={`product-avatar ${isLow(p) ? 'low' : 'ok'}`}>
                {p.name.charAt(0).toUpperCase()}
              </div>
              <div className="product-info">
                <h2>{p.name}</h2>
                <p>
                  SKU {p.sku}
                  {p.category ? ` · ${p.category}` : ''}
                </p>
                <p>
                  Compra {brl(p.cost_price)} · Venda {brl(p.sale_price)}
                </p>
              </div>
              <div className={`stock-pill ${isLow(p) ? 'low' : 'ok'}`}>
                <strong>{p.current_stock}</strong>
                <span>unid.</span>
              </div>
            </div>

            {isLow(p) && (
              <div className="low-warning">
                <IonIcon icon={alertCircleOutline} />
                Estoque baixo! O mínimo é {p.min_stock} — hora de repor.
              </div>
            )}

            <div className="product-actions">
              <IonButton color="success" onClick={() => promptEntry(p)}>
                <IonIcon slot="start" icon={addCircleOutline} />
                Chegou mais
              </IonButton>
              <IonButton color="medium" fill="outline" onClick={() => promptAdjust(p)}>
                <IonIcon slot="start" icon={createOutline} />
                Corrigir
              </IonButton>
              <IonButton
                className="delete-btn"
                color="danger"
                fill="clear"
                onClick={() => confirmDelete(p)}
              >
                <IonIcon slot="icon-only" icon={trashOutline} />
              </IonButton>
            </div>
          </div>
        ))}

        {products.length > 0 && (
          <div className="tip-card">
            💡 Dica: você também pode falar com o Assistente — “chegaram 20
            camisetas” ou “quantas bermudas ainda tenho?”
          </div>
        )}

        <IonFab vertical="bottom" horizontal="end" slot="fixed">
          <IonFabButton onClick={() => setModalOpen(true)}>
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>

        <IonActionSheet
          isOpen={!!sheetProduct}
          header={
            sheetProduct
              ? `${sheetProduct.name} — ${sheetProduct.current_stock} un. em estoque`
              : undefined
          }
          onDidDismiss={() => setSheetProduct(null)}
          buttons={[
            {
              text: 'Chegou mais (somar ao estoque)',
              icon: addCircleOutline,
              handler: () => {
                if (sheetProduct) promptEntry(sheetProduct);
              },
            },
            {
              text: 'Corrigir quantidade',
              icon: createOutline,
              handler: () => {
                if (sheetProduct) promptAdjust(sheetProduct);
              },
            },
            {
              text: 'Excluir produto',
              role: 'destructive',
              icon: trashOutline,
              handler: () => {
                if (sheetProduct) confirmDelete(sheetProduct);
              },
            },
            { text: 'Voltar', role: 'cancel' },
          ]}
        />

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
                  label="Qual o nome do produto?"
                  labelPlacement="stacked"
                  placeholder="Ex.: Camiseta Básica"
                  value={form.name}
                  onIonInput={(e) => setField('name', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Código (SKU)"
                  labelPlacement="stacked"
                  placeholder="Ex.: CAM001"
                  value={form.sku}
                  onIonInput={(e) => setField('sku', e.detail.value)}
                />
                <IonNote slot="helper">
                  Um código curto para identificar o produto. Pode inventar!
                </IonNote>
              </IonItem>
              <IonItem>
                <IonInput
                  label="Quanto você paga por ele? (R$)"
                  labelPlacement="stacked"
                  type="number"
                  placeholder="Ex.: 25,00"
                  value={form.cost_price || undefined}
                  onIonInput={(e) => setField('cost_price', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Por quanto você vende? (R$)"
                  labelPlacement="stacked"
                  type="number"
                  placeholder="Ex.: 49,90"
                  value={form.sale_price || undefined}
                  onIonInput={(e) => setField('sale_price', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Quantas unidades você tem agora?"
                  labelPlacement="stacked"
                  type="number"
                  placeholder="Ex.: 50"
                  value={form.current_stock || undefined}
                  onIonInput={(e) => setField('current_stock', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Avisar quando restar quantas? (estoque mínimo)"
                  labelPlacement="stacked"
                  type="number"
                  placeholder="Ex.: 10"
                  value={form.min_stock || undefined}
                  onIonInput={(e) => setField('min_stock', e.detail.value)}
                />
              </IonItem>
              <IonItem>
                <IonInput
                  label="Categoria (opcional)"
                  labelPlacement="stacked"
                  placeholder="Ex.: Roupas"
                  value={form.category}
                  onIonInput={(e) => setField('category', e.detail.value)}
                />
              </IonItem>
            </IonList>
            <div className="ion-padding">
              <IonButton
                expand="block"
                size="large"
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
