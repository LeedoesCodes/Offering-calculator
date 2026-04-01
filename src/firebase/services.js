import { collection, addDoc, getDocs, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db } from "./config";

const ALLOCATIONS_COLLECTION = "allocations";

export async function saveAllocation(allocationData) {
  try {
    const docRef = await addDoc(collection(db, ALLOCATIONS_COLLECTION), {
      ...allocationData,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (e) {
    console.error("Error adding document: ", e);
    throw e;
  }
}

export async function getAllocations() {
  try {
    const allocationsQuery = query(
      collection(db, ALLOCATIONS_COLLECTION),
      orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(allocationsQuery);
    const data = [];
    querySnapshot.forEach((doc) => {
      data.push({ id: doc.id, ...doc.data() });
    });
    return data;
  } catch (e) {
    console.error("Error fetching documents: ", e);
    return [];
  }
}
