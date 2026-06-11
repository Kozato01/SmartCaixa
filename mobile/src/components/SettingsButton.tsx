import { IonButton, IonButtons, IonIcon } from '@ionic/react';
import { settingsOutline } from 'ionicons/icons';

/** Engrenagem de Ajustes exibida no header de todas as abas. */
const SettingsButton: React.FC = () => (
  <IonButtons slot="end">
    <IonButton routerLink="/ajustes" aria-label="Ajustes">
      <IonIcon slot="icon-only" icon={settingsOutline} />
    </IonButton>
  </IonButtons>
);

export default SettingsButton;
