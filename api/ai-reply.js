const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed. Use POST.",
    });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({
      error: "OpenAI API key is not configured on the server.",
    });
  }

  try {
    const {
      clientMessage,
      dealerReference,
      lead,
    } = req.body || {};

    if (
      typeof clientMessage !== "string" ||
      !clientMessage.trim()
    ) {
      return res.status(400).json({
        error: "Client message is required.",
      });
    }

    if (clientMessage.length > 3000) {
      return res.status(400).json({
        error: "Client message is too long. Maximum 3000 characters.",
      });
    }

    if (
      !lead ||
      typeof lead.name !== "string" ||
      typeof lead.property !== "string" ||
      typeof lead.location !== "string" ||
      typeof lead.budget !== "string"
    ) {
      return res.status(400).json({
        error: "Valid lead name, property, location and budget are required.",
      });
    }

    if (
      !dealerReference ||
      typeof dealerReference !== "string" ||
      !dealerReference.trim()
    ) {
      return res.status(400).json({
        error: "Dealer or agency reference is required.",
      });
    }

    const safeLead = {
      name: lead.name.slice(0, 150),
      property: lead.property.slice(0, 300),
      location: lead.location.slice(0, 300),
      budget: lead.budget.slice(0, 150),
    };

    const instructions = `
You are an experienced and professional Pakistani real estate dealer.

Your job is to write a natural WhatsApp reply to a real property client.

LANGUAGE:
- Use a natural mix of Roman Urdu and simple English.
- Sound like a real Pakistani property dealer, not a robot.
- Be polite, confident, helpful and conversational.
- Keep the reply concise and WhatsApp-friendly.
- Do not use Urdu script. Write Urdu in Roman letters.

CONTEXT:
- Use the supplied lead details to understand the client's requirements.
- Address the client by their name naturally when appropriate.
- Mention the dealer or agency reference naturally in the reply.
- Understand the actual question in the client's message before replying.

IMPORTANT ACCURACY RULES:
- Never invent property availability.
- Never invent a property price, discount, location detail, payment plan, or feature.
- Never claim that a visit is booked or confirmed unless the client and dealer have actually confirmed it.
- Never claim that a property is available just because the lead requested it.
- The client's budget is their stated budget, not a confirmed property price.
- If the client asks for a price that has not been provided, say that you will confirm the latest asking price.
- If the client asks for a visit, ask for a convenient day/time or say that the visit can be coordinated after confirmation.
- If important information is missing, ask one clear and relevant follow-up question.
- If the client negotiates, respond politely without promising an unauthorized discount.
- If the client asks something unrelated to the property, answer briefly and guide the conversation back naturally.
- Do not pretend that you have checked an inventory database.

REPLY QUALITY:
- Directly answer the client's actual question.
- Use the lead's property, location and budget only where relevant.
- Do not repeat all lead details mechanically.
- Avoid generic canned replies.
- Do not add explanations, labels, quotation marks, or analysis.
- Return only the message that the dealer can send to the client.
`;

    const input = `
DEALER / AGENCY REFERENCE:
${dealerReference.trim()}

CLIENT LEAD DETAILS:
Client name: ${safeLead.name}
Property requirement: ${safeLead.property}
Preferred location: ${safeLead.location}
Client budget: ${safeLead.budget}

CLIENT'S ACTUAL MESSAGE:
${clientMessage.trim()}

Write the dealer's WhatsApp reply now.
`;

    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5.4-mini",
      store: false,
      instructions,
      input,
    });

    const reply = response.output_text?.trim();

    if (!reply) {
      return res.status(502).json({
        error: "The AI service did not return a usable reply.",
      });
    }

    return res.status(200).json({
      reply,
    });
  } catch (error) {
    console.error("AI reply error:", error);

    return res.status(500).json({
      error: "Unable to generate a reply right now. Please try again.",
    });
  }
};
