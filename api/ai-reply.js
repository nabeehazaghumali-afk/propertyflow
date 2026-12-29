export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "Gemini API key is not configured on the server." });
  }

  try {
    const { clientMessage, dealerReference, lead } = req.body || {};

    if (!clientMessage || !clientMessage.trim()) {
      return res.status(400).json({ error: "Client message is required." });
    }
    if (!lead || !lead.name || !lead.property || !lead.location || !lead.budget) {
      return res.status(400).json({ error: "Valid lead name, property, location and budget are required." });
    }
    if (!dealerReference || !dealerReference.trim()) {
      return res.status(400).json({ error: "Dealer or agency reference is required." });
    }

    const prompt = `
You are an experienced and professional Pakistani real estate dealer.
Write a natural WhatsApp reply to a real property client.
Use natural mix of Roman Urdu and simple English. Sound like a real Pakistani dealer, not a robot. Be polite, confident, helpful.
Do NOT use Urdu script. Write Urdu in Roman letters.
Address client by name naturally. Mention dealer reference naturally: ${dealerReference.trim()}
Do NOT invent property availability, price, discount, location detail, payment plan. Do NOT claim visit is booked. Budget is client's stated budget, not confirmed price. If price not provided, say you will confirm latest asking price. If client asks for visit, ask for convenient day/time. If info missing, ask one clear follow-up question. If client negotiates, respond politely without promising unauthorized discount.
Return ONLY the message dealer can send, no labels, no quotation marks, no explanation.

CLIENT LEAD:
Name: ${lead.name}
Property: ${lead.property}
Location: ${lead.location}
Budget: ${lead.budget}

CLIENT'S ACTUAL MESSAGE:
${clientMessage.trim()}

Write dealer's WhatsApp reply now.
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini error:", data);
      return res.status(500).json({ error: "Unable to generate a reply right now. Please try again." });
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!reply) {
      return res.status(502).json({ error: "The AI service did not return a usable reply." });
    }

    return res.status(200).json({ reply });
  } catch (error) {
    console.error("AI reply error:", error);
    return res.status(500).json({ error: "Unable to generate a reply right now. Please try again." });
  }
}
