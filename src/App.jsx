import React, { useEffect, useMemo, useState } from "react";

const KEYS = {
  leads: "propertyflow_leads_v1",
  replies: "propertyflow_replies_v1",
  notifications: "propertyflow_notifications_v1",
  dealer: "propertyflow_dealer_v1",
};

function loadData(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatDate(value) {
  if (!value) return "Not scheduled";
  return new Date(value).toLocaleString();
}

function normalizePhone(phone) {
  let digits = String(phone || "").replace(/\D/g, "");

  // Convert common Pakistani local mobile format to international format.
  if (digits.startsWith("03")) {
    digits = `92${digits.slice(1)}`;
  }

  // Remove international dialing prefix if entered.
  if (digits.startsWith("0092")) {
    digits = digits.slice(2);
  }

  return digits;
}

function playNotificationSound() {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    const audio = new AudioContextClass();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, audio.currentTime);
    oscillator.frequency.setValueAtTime(660, audio.currentTime + 0.13);

    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.15,
      audio.currentTime + 0.02
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      audio.currentTime + 0.35
    );

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.start();
    oscillator.stop(audio.currentTime + 0.36);

    oscillator.onended = () => audio.close();
  } catch (error) {
    console.warn("Notification sound unavailable:", error);
  }
}

const initialForm = {
  name: "",
  phone: "",
  property: "",
  location: "",
  budget: "",
  followUpDate: "",
};

export default function App() {
  const [leads, setLeads] = useState(() =>
    loadData(KEYS.leads, [])
  );

  const [replies, setReplies] = useState(() =>
    loadData(KEYS.replies, [])
  );

  const [notifications, setNotifications] = useState(() =>
    loadData(KEYS.notifications, [])
  );

  const [dealerReference, setDealerReference] = useState(() =>
    loadData(KEYS.dealer, "")
  );

  const [activeTab, setActiveTab] = useState("leads");
  const [form, setForm] = useState(initialForm);
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [clientMessage, setClientMessage] = useState("");
  const [generatedReply, setGeneratedReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    localStorage.setItem(KEYS.leads, JSON.stringify(leads));
  }, [leads]);

  useEffect(() => {
    localStorage.setItem(KEYS.replies, JSON.stringify(replies));
  }, [replies]);

  useEffect(() => {
    localStorage.setItem(
      KEYS.notifications,
      JSON.stringify(notifications)
    );
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem(KEYS.dealer, JSON.stringify(dealerReference));
  }, [dealerReference]);

  const selectedLead = useMemo(
    () => leads.find((lead) => lead.id === selectedLeadId) || null,
    [leads, selectedLeadId]
  );

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const today = new Date().toISOString().slice(0, 10);

  const overdueLeads = leads.filter(
    (lead) => lead.followUpDate && lead.followUpDate < today
  );

  const dueTodayLeads = leads.filter(
    (lead) => lead.followUpDate === today
  );

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function addLead(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const phone = normalizePhone(form.phone);

    if (!form.name.trim()) {
      setError("Client name is required.");
      return;
    }

    if (phone.length < 10 || phone.length > 15) {
      setError("Please enter a valid phone number with country code.");
      return;
    }

    if (
      !form.property.trim() ||
      !form.location.trim() ||
      !form.budget.trim()
    ) {
      setError("Property, location and budget are required.");
      return;
    }

    const newLead = {
      id: makeId(),
      name: form.name.trim(),
      phone,
      property: form.property.trim(),
      location: form.location.trim(),
      budget: form.budget.trim(),
      followUpDate: form.followUpDate || "",
      createdAt: new Date().toISOString(),
    };

    setLeads((previous) => [newLead, ...previous]);
    setSelectedLeadId(newLead.id);
    setForm(initialForm);
    setSuccess("Lead successfully saved.");
    setActiveTab("client");
  }

  function addNotification(title, message, relatedLeadId) {
    const notification = {
      id: makeId(),
      title,
      message,
      relatedLeadId,
      createdAt: new Date().toISOString(),
      read: false,
    };

    setNotifications((previous) => [
      notification,
      ...previous,
    ]);

    playNotificationSound();
  }

  async function generateAIReply(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setGeneratedReply("");

    if (!selectedLead) {
      setError("Please add and select a real lead first.");
      return;
    }

    if (!clientMessage.trim()) {
      setError("Please enter the client's actual message.");
      return;
    }

    if (!dealerReference.trim()) {
      setError("Please enter your dealer or agency reference first.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/ai-reply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          clientMessage: clientMessage.trim(),
          dealerReference: dealerReference.trim(),
          lead: {
            name: selectedLead.name,
            phone: selectedLead.phone,
            property: selectedLead.property,
            budget: selectedLead.budget,
            location: selectedLead.location,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Could not generate an AI reply."
        );
      }

      if (!data.reply || typeof data.reply !== "string") {
        throw new Error("The AI service returned an empty reply.");
      }

      const replyRecord = {
        id: makeId(),
        leadId: selectedLead.id,
        leadName: selectedLead.name,
        phone: selectedLead.phone,
        clientMessage: clientMessage.trim(),
        reply: data.reply.trim(),
        createdAt: new Date().toISOString(),
        status: "AI Replied",
      };

      setGeneratedReply(data.reply.trim());
      setReplies((previous) => [replyRecord, ...previous]);

      addNotification(
        `AI reply ready for ${selectedLead.name}`,
        data.reply.trim(),
        selectedLead.id
      );

      setSuccess("AI reply generated successfully.");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function markAllNotificationsRead() {
    setNotifications((previous) =>
      previous.map((item) => ({
        ...item,
        read: true,
      }))
    );
  }

  function openWhatsApp(phone, message, replyId) {
    const normalized = normalizePhone(phone);

    if (!normalized || normalized.length < 10) {
      setError("This lead does not have a valid phone number.");
      return;
    }

    const url = `https://wa.me/${normalized}?text=${encodeURIComponent(
      message
    )}`;

    window.open(url, "_blank", "noopener,noreferrer");

    // This records that the WhatsApp link was opened, not that
    // the message was actually sent.
    setReplies((previous) =>
      previous.map((item) =>
        item.id === replyId
          ? { ...item, status: "WhatsApp Opened" }
          : item
      )
    );
  }

  function deleteLead(leadId) {
    const confirmed = window.confirm(
      "Delete this lead from this browser?"
    );

    if (!confirmed) return;

    setLeads((previous) =>
      previous.filter((lead) => lead.id !== leadId)
    );

    if (selectedLeadId === leadId) {
      setSelectedLeadId("");
      setGeneratedReply("");
    }
  }

  const tabs = [
    { id: "leads", label: "Leads" },
    { id: "followup", label: "Smart Follow-up" },
    { id: "client", label: "Client Test Mode" },
    { id: "replies", label: "AI Replies" },
    { id: "matching", label: "Matching" },
    { id: "notifications", label: "Notifications" },
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-[#102746] text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div>
            <h1 className="text-2xl font-bold tracking-wide">
              PropertyFlow
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Real estate lead follow-up system
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab("notifications")}
              className="relative rounded-lg bg-white/10 px-4 py-2 hover:bg-white/20"
            >
              Notifications
              {unreadCount > 0 && (
                <span className="ml-2 rounded-full bg-red-500 px-2 py-1 text-xs font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-7">
        <nav className="mb-7 flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setError("");
                setSuccess("");
              }}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? "bg-[#102746] text-white shadow"
                  : "bg-white text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
              {tab.id === "notifications" && unreadCount > 0
                ? ` (${unreadCount})`
                : ""}
            </button>
          ))}
        </nav>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {activeTab === "leads" && (
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-xl font-bold">
                Add New Lead
              </h2>

              <form onSubmit={addLead} className="space-y-4">
                <Field
                  label="Client Name"
                  name="name"
                  value={form.name}
                  onChange={updateForm}
                  placeholder="Enter real client name"
                />

                <Field
                  label="Client Phone Number"
                  name="phone"
                  value={form.phone}
                  onChange={updateForm}
                  placeholder="+92 3XX XXXXXXX"
                />

                <Field
                  label="Property Requirement"
                  name="property"
                  value={form.property}
                  onChange={updateForm}
                  placeholder="e.g. 5 Marla house"
                />

                <Field
                  label="Required Location"
                  name="location"
                  value={form.location}
                  onChange={updateForm}
                  placeholder="Enter client's preferred area"
                />

                <Field
                  label="Client Budget"
                  name="budget"
                  value={form.budget}
                  onChange={updateForm}
                  placeholder="e.g. 80 Lakh PKR"
                />

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Next Follow-up Date (optional)
                  </label>
                  <input
                    type="date"
                    name="followUpDate"
                    value={form.followUpDate}
                    onChange={updateForm}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#102746] px-4 py-3 font-semibold text-white hover:bg-[#1b3c65]"
                >
                  Save Real Lead
                </button>
              </form>
            </div>

            <div className="rounded-xl bg-white p-6 shadow-sm">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Real Leads</h2>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-sm">
                  {leads.length} total
                </span>
              </div>

              {leads.length === 0 ? (
                <EmptyState text="No leads yet. Add your first real client using the form." />
              ) : (
                <div className="space-y-3">
                  {leads.map((lead) => (
                    <div
                      key={lead.id}
                      className="rounded-lg border border-slate-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold">{lead.name}</h3>
                          <p className="text-sm text-slate-500">
                            {lead.phone}
                          </p>
                        </div>
                        <button
                          onClick={() => deleteLead(lead.id)}
                          className="text-sm text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>

                      <div className="mt-3 space-y-1 text-sm">
                        <p>
                          <strong>Property:</strong> {lead.property}
                        </p>
                        <p>
                          <strong>Location:</strong> {lead.location}
                        </p>
                        <p>
                          <strong>Budget:</strong> {lead.budget}
                        </p>
                        <p className="text-slate-500">
                          Follow-up: {formatDate(lead.followUpDate)}
                        </p>
                      </div>

                      <button
                        onClick={() => {
                          setSelectedLeadId(lead.id);
                          setGeneratedReply("");
                          setActiveTab("client");
                        }}
                        className="mt-4 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                      >
                        Test Client Message
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "followup" && (
          <section>
            <h2 className="mb-5 text-xl font-bold">
              Smart Follow-up
            </h2>

            <div className="mb-6 grid gap-4 sm:grid-cols-2">
              <StatCard
                title="Overdue Follow-ups"
                value={overdueLeads.length}
              />
              <StatCard
                title="Due Today"
                value={dueTodayLeads.length}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <LeadGroup
                title="Overdue"
                leads={overdueLeads}
                onSelect={(id) => {
                  setSelectedLeadId(id);
                  setActiveTab("client");
                }}
              />
              <LeadGroup
                title="Due Today"
                leads={dueTodayLeads}
                onSelect={(id) => {
                  setSelectedLeadId(id);
                  setActiveTab("client");
                }}
              />
            </div>

            <p className="mt-5 text-sm text-slate-500">
              Follow-up lists are calculated from the dates entered
              in your real lead records.
            </p>
          </section>
        )}

        {activeTab === "client" && (
          <section className="mx-auto max-w-3xl rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              Client Test Mode
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter the client's actual message. OpenAI will generate
              a response using that message and the selected lead details.
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Dealer / Agency Reference
                </label>
                <input
                  value={dealerReference}
                  onChange={(event) =>
                    setDealerReference(event.target.value)
                  }
                  placeholder="Your name or agency name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
                />
                <p className="mt-1 text-xs text-slate-500">
                  This reference will be included naturally in AI replies.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Select Real Client
                </label>
                <select
                  value={selectedLeadId}
                  onChange={(event) => {
                    setSelectedLeadId(event.target.value);
                    setGeneratedReply("");
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
                >
                  <option value="">Choose a lead</option>
                  {leads.map((lead) => (
                    <option key={lead.id} value={lead.id}>
                      {lead.name} — {lead.phone}
                    </option>
                  ))}
                </select>
              </div>

              {selectedLead && (
                <div className="rounded-lg bg-slate-50 p-4 text-sm">
                  <h3 className="mb-2 font-bold">Selected Lead Details</h3>
                  <p><strong>Name:</strong> {selectedLead.name}</p>
                  <p><strong>Phone:</strong> {selectedLead.phone}</p>
                  <p><strong>Property:</strong> {selectedLead.property}</p>
                  <p><strong>Location:</strong> {selectedLead.location}</p>
                  <p><strong>Budget:</strong> {selectedLead.budget}</p>
                </div>
              )}

              <form onSubmit={generateAIReply}>
                <label className="mb-1 block text-sm font-medium">
                  Actual Client Message
                </label>
                <textarea
                  rows={5}
                  value={clientMessage}
                  onChange={(event) =>
                    setClientMessage(event.target.value)
                  }
                  placeholder="Client ka actual message yahan type karein..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
                />

                <button
                  type="submit"
                  disabled={loading || leads.length === 0}
                  className="mt-4 w-full rounded-lg bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Generating AI Reply..." : "Generate AI Reply"}
                </button>
              </form>

              {generatedReply && (
                <div className="rounded-xl border border-green-200 bg-green-50 p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="font-bold text-green-900">
                      Generated AI Reply
                    </h3>
                    <span className="text-xs text-green-700">
                      Ready
                    </span>
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-7 text-slate-800">
                    {generatedReply}
                  </p>

                  <button
                    onClick={() =>
                      GenCopy(generatedReply)
                    }
                    className="mt-4 rounded-lg border border-green-700 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-100"
                  >
                    Copy Reply
                  </button>

                  {selectedLead && (
                    <button
                      onClick={() =>
                        window.open(
                          `https://wa.me/${normalizePhone(
                            selectedLead.phone
                          )}?text=${encodeURIComponent(generatedReply)}`,
                          "_blank",
                          "noopener,noreferrer"
                        )
                      }
                      className="ml-2 mt-4 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                    >
                      Open WhatsApp
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === "replies" && (
          <section>
            <h2 className="mb-5 text-xl font-bold">
              Dealer AI Reply List
            </h2>

            {replies.length === 0 ? (
              <EmptyState text="No AI replies yet. Generate a reply from Client Test Mode." />
            ) : (
              <div className="space-y-4">
                {replies.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold">{item.leadName}</h3>
                        <p className="text-xs text-slate-500">
                          {item.phone} · {formatDate(item.createdAt)}
                        </p>
                      </div>
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {item.status}
                      </span>
                    </div>

                    <div className="mt-4 rounded-lg bg-slate-50 p-3">
                      <p className="mb-1 text-xs font-bold uppercase text-slate-500">
                        Client Message
                      </p>
                      <p className="whitespace-pre-wrap text-sm">
                        {item.clientMessage}
                      </p>
                    </div>

                    <div className="mt-3 rounded-lg border border-green-100 bg-green-50 p-3">
                      <p className="mb-1 text-xs font-bold uppercase text-green-700">
                        AI Reply
                      </p>
                      <p className="whitespace-pre-wrap text-sm leading-6">
                        {item.reply}
                      </p>
                    </div>

                    <button
                      onClick={() =>
                        openWhatsApp(
                          item.phone,
                          item.reply,
                          item.id
                        )
                      }
                      className="mt-4 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                    >
                      Send on WhatsApp
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "matching" && (
          <section className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">Simple Matching</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Property matching requires a real property inventory.
              No inventory source is connected yet, so PropertyFlow
              will not display invented property matches.
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Once a verified property inventory is connected, this
              screen can match client requirements against actual listings.
            </p>
          </section>
        )}

        {activeTab === "notifications" && (
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Notifications</h2>
                <p className="text-sm text-slate-500">
                  {unreadCount} unread
                </p>
              </div>

              <button
                onClick={markAllNotificationsRead}
                disabled={unreadCount === 0}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                Mark all as read
              </button>
            </div>

            {notifications.length === 0 ? (
              <EmptyState text="No notifications yet. A notification will appear after an AI reply is generated." />
            ) : (
              <div className="space-y-3">
                {notifications.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-4 ${
                      item.read
                        ? "border-slate-200 bg-white"
                        : "border-blue-200 bg-blue-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-bold">{item.title}</h3>
                      {!item.read && (
                        <span className="rounded-full bg-blue-600 px-2 py-1 text-xs text-white">
                          New
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-slate-700">
                      {item.message}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {formatDate(item.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        PropertyFlow · Your lead data is stored in this browser.
      </footer>
    </div>
  );
}

function Field({ label, name, value, onChange, placeholder }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
      />
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-3xl font-bold text-[#102746]">
        {value}
      </p>
    </div>
  );
}

function LeadGroup({ title, leads, onSelect }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h3 className="mb-4 font-bold">{title}</h3>

      {leads.length === 0 ? (
        <p className="text-sm text-slate-500">
          No leads in this category.
        </p>
      ) : (
        <div className="space-y-3">
          {leads.map((lead) => (
            <div
              key={lead.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3"
            >
              <div>
                <p className="font-semibold">{lead.name}</p>
                <p className="text-sm text-slate-500">
                  {lead.property} · {lead.location}
                </p>
              </div>
              <button
                onClick={() => onSelect(lead.id)}
                className="rounded-lg bg-[#102746] px-3 py-2 text-xs font-semibold text-white"
              >
                Follow up
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
      {text}
    </div>
  );
}

function GenCopy(text) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => {
      window.prompt("Copy your AI reply:", text);
    });
  } else {
    window.prompt("Copy your AI reply:", text);
  }
}
