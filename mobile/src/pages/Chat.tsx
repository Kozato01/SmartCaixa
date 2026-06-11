import {
  IonButton,
  IonChip,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { send } from 'ionicons/icons';
import { useRef, useState } from 'react';
import { api } from '../services/api';
import './Chat.css';

interface Message {
  role: 'user' | 'agent';
  text: string;
}

const SUGGESTIONS = [
  'Quanto vendi hoje?',
  'Qual meu caixa atual?',
  'O que preciso repor?',
  'Qual produto vende mais?',
];

const Chat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const sessionId = useRef<string | undefined>(undefined);
  const contentRef = useRef<HTMLIonContentElement>(null);

  const sendMessage = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: message }]);
    setLoading(true);
    setTimeout(() => contentRef.current?.scrollToBottom(300), 100);
    try {
      const reply = await api.chat(message, sessionId.current);
      sessionId.current = reply.session_id;
      setMessages((prev) => [
        ...prev,
        { role: 'agent', text: reply.response || 'Não consegui responder agora.' },
      ]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: 'agent', text: `⚠️ ${(e as Error).message}` },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => contentRef.current?.scrollToBottom(300), 100);
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Assistente</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent ref={contentRef} className="ion-padding">
        {messages.length === 0 && (
          <div className="chat-empty">
            <p>
              Converse com o assistente do seu negócio. Você pode registrar vendas,
              consultar estoque, caixa e lucro em linguagem natural.
            </p>
            {SUGGESTIONS.map((s) => (
              <IonChip key={s} onClick={() => sendMessage(s)}>
                <IonLabel>{s}</IonLabel>
              </IonChip>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.role}`}>
            {m.text}
          </div>
        ))}
        {loading && (
          <div className="chat-bubble agent">
            <IonSpinner name="dots" />
          </div>
        )}
      </IonContent>
      <IonFooter>
        <IonToolbar>
          <IonItem lines="none">
            <IonInput
              placeholder="Ex.: vendi 2 camisetas"
              value={input}
              onIonInput={(e) => setInput(e.detail.value ?? '')}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
            />
            <IonButton
              slot="end"
              onClick={() => sendMessage(input)}
              disabled={loading || !input.trim()}
            >
              <IonIcon icon={send} />
            </IonButton>
          </IonItem>
        </IonToolbar>
      </IonFooter>
    </IonPage>
  );
};

export default Chat;
