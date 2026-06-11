import {
  IonButton,
  IonButtons,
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
import {
  cameraOutline,
  closeCircle,
  micOutline,
  send,
  volumeHighOutline,
  volumeMuteOutline,
} from 'ionicons/icons';
import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import './Chat.css';

interface Message {
  role: 'user' | 'agent';
  text: string;
  imageUrl?: string;
}

const SUGGESTIONS = [
  'Quanto vendi hoje?',
  'Qual meu caixa atual?',
  'O que preciso repor?',
  'Qual produto vende mais?',
];

// Reconhecimento de voz (Chrome/Edge); indisponível em alguns navegadores
const SpeechRecognitionImpl =
  (window as unknown as Record<string, any>).SpeechRecognition ??
  (window as unknown as Record<string, any>).webkitSpeechRecognition;

const ttsAvailable = 'speechSynthesis' in window;

const stripMarkdown = (text: string): string =>
  text
    .replace(/[*_#`]/g, '')
    .replace(/^\s*-\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();

const Chat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [listening, setListening] = useState(false);
  const sessionId = useRef<string | undefined>(undefined);
  const contentRef = useRef<HTMLIonContentElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const voiceOnRef = useRef(voiceOn);
  voiceOnRef.current = voiceOn;

  useEffect(() => {
    if (!voiceOn && ttsAvailable) window.speechSynthesis.cancel();
  }, [voiceOn]);

  useEffect(
    () => () => {
      if (ttsAvailable) window.speechSynthesis.cancel();
    },
    [],
  );

  const speak = (text: string) => {
    if (!voiceOnRef.current || !ttsAvailable) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(stripMarkdown(text));
    utterance.lang = 'pt-BR';
    utterance.rate = 1.05;
    window.speechSynthesis.speak(utterance);
  };

  const attachPhoto = (file: File | null) => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhoto(file);
    setPhotoUrl(file ? URL.createObjectURL(file) : null);
  };

  const sendMessage = async (text: string) => {
    const message = text.trim();
    const attached = photo;
    if ((!message && !attached) || loading) return;

    const effectiveText =
      message ||
      'Veja a foto e me diga quais produtos do meu catálogo você reconhece.';

    setInput('');
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: message, imageUrl: photoUrl ?? undefined },
    ]);
    setPhoto(null);
    setPhotoUrl(null);
    setLoading(true);
    setTimeout(() => contentRef.current?.scrollToBottom(300), 100);
    try {
      const reply = attached
        ? await api.chatPhoto(attached, effectiveText, sessionId.current)
        : await api.chat(effectiveText, sessionId.current);
      sessionId.current = reply.session_id;
      const answer = reply.response || 'Não consegui responder agora.';
      setMessages((prev) => [...prev, { role: 'agent', text: answer }]);
      speak(answer);
    } catch (e) {
      const errorText = `⚠️ ${(e as Error).message}`;
      setMessages((prev) => [...prev, { role: 'agent', text: errorText }]);
    } finally {
      setLoading(false);
      setTimeout(() => contentRef.current?.scrollToBottom(300), 100);
    }
  };

  const startListening = () => {
    if (!SpeechRecognitionImpl || listening) return;
    const recognition = new SpeechRecognitionImpl();
    recognition.lang = 'pt-BR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript as string;
      sendMessage(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    setListening(true);
    recognition.start();
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Assistente</IonTitle>
          {ttsAvailable && (
            <IonButtons slot="end">
              <IonButton onClick={() => setVoiceOn((v) => !v)}>
                <IonIcon
                  slot="icon-only"
                  icon={voiceOn ? volumeHighOutline : volumeMuteOutline}
                />
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>
      <IonContent ref={contentRef} className="ion-padding">
        {messages.length === 0 && (
          <div className="chat-empty">
            <p>
              Converse com o assistente do seu negócio: registre vendas, consulte
              estoque, caixa e lucro do seu jeito — falando, digitando ou por foto.
            </p>
            <p>
              📷 Mande uma <strong>foto dos produtos</strong> e diga: “chegaram
              esses para a loja” ou “esses saíram”.
            </p>
            {SpeechRecognitionImpl && (
              <p>
                🎤 Ou toque no microfone e <strong>fale</strong> — ele responde em
                voz alta!
              </p>
            )}
            {SUGGESTIONS.map((s) => (
              <IonChip key={s} onClick={() => sendMessage(s)}>
                <IonLabel>{s}</IonLabel>
              </IonChip>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.role}`}>
            {m.imageUrl && <img src={m.imageUrl} alt="foto enviada" />}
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
        {photoUrl && (
          <div className="photo-preview">
            <img src={photoUrl} alt="foto anexada" />
            <span>Foto anexada — diga o que aconteceu com esses produtos</span>
            <IonButton fill="clear" color="medium" onClick={() => attachPhoto(null)}>
              <IonIcon slot="icon-only" icon={closeCircle} />
            </IonButton>
          </div>
        )}
        <IonToolbar>
          <IonItem lines="none">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                attachPhoto(e.target.files?.[0] ?? null);
                e.target.value = '';
              }}
            />
            <IonButton
              slot="start"
              fill="clear"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
            >
              <IonIcon icon={cameraOutline} />
            </IonButton>
            {SpeechRecognitionImpl && (
              <IonButton
                slot="start"
                fill={listening ? 'solid' : 'clear'}
                color={listening ? 'danger' : 'primary'}
                onClick={startListening}
                disabled={loading}
              >
                <IonIcon icon={micOutline} />
              </IonButton>
            )}
            <IonInput
              placeholder={
                listening
                  ? 'Ouvindo você…'
                  : photo
                    ? 'Ex.: chegaram esses produtos'
                    : 'Ex.: vendi 2 camisetas'
              }
              value={input}
              onIonInput={(e) => setInput(e.detail.value ?? '')}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
            />
            <IonButton
              slot="end"
              onClick={() => sendMessage(input)}
              disabled={loading || (!input.trim() && !photo)}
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
