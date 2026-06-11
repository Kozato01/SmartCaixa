import { Redirect, Route } from 'react-router-dom';
import {
  IonApp,
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
  setupIonicReact,
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import {
  cartOutline,
  cashOutline,
  chatbubblesOutline,
  cubeOutline,
  homeOutline,
} from 'ionicons/icons';

import Dashboard from './pages/Dashboard';
import Vendas from './pages/Vendas';
import Estoque from './pages/Estoque';
import Financeiro from './pages/Financeiro';
import Chat from './pages/Chat';
import Ajustes from './pages/Ajustes';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Theme variables */
import './theme/variables.css';
import './theme/global.css';

setupIonicReact();

const App: React.FC = () => (
  <IonApp>
    <IonReactRouter>
      <IonTabs>
        <IonRouterOutlet>
          <Route exact path="/dashboard">
            <Dashboard />
          </Route>
          <Route exact path="/vendas">
            <Vendas />
          </Route>
          <Route exact path="/estoque">
            <Estoque />
          </Route>
          <Route exact path="/financeiro">
            <Financeiro />
          </Route>
          <Route exact path="/chat">
            <Chat />
          </Route>
          <Route exact path="/ajustes">
            <Ajustes />
          </Route>
          <Route exact path="/">
            <Redirect to="/dashboard" />
          </Route>
        </IonRouterOutlet>
        <IonTabBar slot="bottom">
          <IonTabButton tab="dashboard" href="/dashboard">
            <IonIcon icon={homeOutline} />
            <IonLabel>Início</IonLabel>
          </IonTabButton>
          <IonTabButton tab="chat" href="/chat">
            <IonIcon icon={chatbubblesOutline} />
            <IonLabel>Assistente</IonLabel>
          </IonTabButton>
          <IonTabButton tab="vendas" href="/vendas">
            <IonIcon icon={cartOutline} />
            <IonLabel>Vendas</IonLabel>
          </IonTabButton>
          <IonTabButton tab="estoque" href="/estoque">
            <IonIcon icon={cubeOutline} />
            <IonLabel>Estoque</IonLabel>
          </IonTabButton>
          <IonTabButton tab="financeiro" href="/financeiro">
            <IonIcon icon={cashOutline} />
            <IonLabel>Financeiro</IonLabel>
          </IonTabButton>
        </IonTabBar>
      </IonTabs>
    </IonReactRouter>
  </IonApp>
);

export default App;
