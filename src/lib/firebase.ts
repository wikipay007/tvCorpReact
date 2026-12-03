import { CONFIG } from '../config';

/** Firebase só é carregado (import dinâmico) quando o modo 'firebase' está ativo. */
let promessa: Promise<{
  auth: import('firebase/auth').Auth;
  db: import('firebase/firestore').Firestore;
  fn: {
    signIn: typeof import('firebase/auth').signInWithEmailAndPassword;
    onAuth: typeof import('firebase/auth').onAuthStateChanged;
    doc: typeof import('firebase/firestore').doc;
    getDoc: typeof import('firebase/firestore').getDoc;
    setDoc: typeof import('firebase/firestore').setDoc;
  };
}> | null = null;

export function getFirebase() {
  if (!promessa) {
    promessa = (async () => {
      const [{ initializeApp }, A, F] = await Promise.all([
        import('firebase/app'),
        import('firebase/auth'),
        import('firebase/firestore'),
      ]);
      const app = initializeApp(CONFIG.firebase);
      return {
        auth: A.getAuth(app),
        db: F.getFirestore(app),
        fn: {
          signIn: A.signInWithEmailAndPassword,
          onAuth: A.onAuthStateChanged,
          doc: F.doc,
          getDoc: F.getDoc,
          setDoc: F.setDoc,
        },
      };
    })();
  }
  return promessa;
}
