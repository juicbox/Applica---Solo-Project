import { createUserWithEmailAndPassword, getAuth } from "firebase/auth";
import { doc, getFirestore, setDoc } from "firebase/firestore";

async function signUp(email, password, username) {
  try {
    // 1. Create auth user
    const auth = getAuth();
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    
    // 2. Store additional user data (username) in Firestore
    const db = getFirestore();
    await setDoc(doc(db, "users", userCredential.user.uid), {
      username: username,
      email: email,
      createdAt: new Date()
    });
    
    console.log("User created successfully!");
  } catch (error) {
    console.error("Error signing up:", error);
  }
}

function UserInfo() {
  return null; // Placeholder, add your UI here if needed
}

export default UserInfo;