
import { useState } from "react";

const initialLeads = [
  {
    id: 1,
    name: "Ali",
    property: "5 Marla House",
    location: "DC Colony Gujranwala",
    budget: "80 Lakh",
    lastContact: "2 days ago",
    status: "Overdue",
    phone: "Not provided",
    conversation: "Asked about a 5 Marla house in DC Colony.",
    nextFollowUp: "Not set",
  },
  {
    id: 2,
    name: "Ahmed",
    property: "10 Marla Plot",
    location: "Citi Housing Gujranwala",
    budget: "1.2 Crore",
    lastContact: "Today",
    status: "Due Today",
    phone: "Not provided",
    conversation: "Interested in a 10 Marla plot.",
    nextFollowUp: "Today",
  },
  {
    id: 3,
    name: "Sara",
    property: "3 Marla House",
    location: "Satellite Town Gujranwala",
    budget: "55 Lakh",
    lastContact: "1 day ago",
    status: "Contacted",
    phone: "Not provided",
    conversation: "Discussed available 3 Marla houses.",
    nextFollowUp: "Not set",
  },
  {
    id: 4,
    name: "Bilal",
    property: "7 Marla House",
    location: "Master City Gujranwala",
    budget: "95 Lakh",
    lastContact: "3 days ago",
    status: "Overdue",
    phone: "Not provided",
    conversation: "Requested details about a 7 Marla house.",
    nextFollowUp: "Not set",
  },
  {
    id: 5,
    name: "Ayesha",
    property: "5 Marla Plot",
    location: "GT Road Gujranwala",
    budget: "70 Lakh",
    lastContact: "Today",
    status: "Due Today",
    phone: "Not provided",
    conversation: "Interested in a 5 Marla plot.",
    nextFollowUp: "Today",
  },
];

const statusStyle = {
  Overdue: "bg-red-50 text-red-600",
  "Due Today": "bg-amber-50 text-amber-700",
  Contacted: "bg-green-50 text-green-700",
};

function App() {
  const [screen, setScreen] = useState("leads");
  const [leads, setLeads] = useState(initialLeads);

  const updateStatus = (id) => {
    setLeads((current) =>
      current.map((lead) =>
        lead.id === id ? { ...lead, status: "Contacted" } : lead
      )
    );
  };

  const selectedLead = leads.find((lead) => lead.name === "Ali");

  const followUpLeads = leads.filter(
    (lead) => lead.status === "Overdue" || lead.status === "Due Today"
  );

  const openWhatsApp = (phone) => {
    if (phone === "Not provided") {
      alert("A customer phone number has not been provided.");
      return;
    }
    window.open(
      `https://wa.me/${phone.replace(/\D/g, "")}`,
      "_blank"
    );
  };

  const Status = ({ status }) => (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        statusStyle[status]
      }`}
    >
      {status}
    </span>
  );

  const LeadCard = ({ lead, showActions = false }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">{lead.name}</h3>
          <p className="mt-1 text-sm text-slate-600">{lead.property}</p>
          <p className="text-sm text-slate-500">{lead.location}</p>
        </div>
        <Status status={lead.status} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
        <div>
          <p className="text-xs text-slate-400">Budget</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            PKR {lead.budget}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Last Contact</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            {lead.lastContact}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Phone Number</p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            {lead.phone}
          </p>
        </div>
      </div>

      {showActions && (
        <>
          <div className="mt-4 rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-500">
              Last Conversation
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {lead.conversation}
            </p>
            <p className="mt-3 text-xs font-semibold text-slate-500">
              Next Follow-up Date
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {lead.nextFollowUp}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => openWhatsApp(lead.phone)}
              className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
            >
              Call Now on WhatsApp
            </button>
            <button
              onClick={() => updateStatus(lead.id)}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Mark as Contacted
            </button>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#102746] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">PropertyFlow</h1>
            <p className="mt-1 text-xs text-slate-300">
              Real Estate Lead Recovery System
            </p>
          </div>

          <nav className="flex flex-wrap gap-2">
            {[
              ["leads", "Leads List"],
              ["followup", "Smart Follow-up"],
              ["matching", "Simple Matching"],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setScreen(key)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  screen === key
                    ? "bg-white text-[#102746]"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">
        {screen === "leads" && (
          <section>
            <div className="mb-6">
              <h2 className="text-2xl font-bold">Leads List</h2>
              <p className="mt-1 text-sm text-slate-500">
                Manage your property inquiries.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {leads.map((lead) => (
                <div key={lead.id}>
                  <LeadCard lead={lead} />
                  {lead.name === "Ali" && (
                    <button
                      onClick={() => setScreen("matching")}
                      className="mt-2 text-sm font-semibold text-blue-700 hover:underline"
                    >
                      Open Ali's Matching Property →
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {screen === "followup" && (
          <section>
            <div className="mb-6">
              <h2 className="text-2xl font-bold">Smart Follow-up</h2>
              <p className="mt-1 text-sm text-slate-500">
                Today's overdue and scheduled follow-ups.
              </p>
            </div>

            <div className="mb-7 grid gap-4 sm:grid-cols-3">
              {[
                ["Total Leads", "128"],
                ["Follow-ups Today", "12"],
                ["Overdue", "5"],
              ].map(([label, number]) => (
                <div
                  key={label}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm text-slate-500">{label}</p>
                  <p className="mt-2 text-3xl font-bold text-[#102746]">
                    {number}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              {followUpLeads.length > 0 ? (
                followUpLeads.map((lead) => (
                  <LeadCard key={lead.id} lead={lead} showActions />
                ))
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
                  No pending follow-ups.
                </div>
              )}
            </div>
          </section>
        )}

        {screen === "matching" && (
          <section>
            <div className="mb-6">
              <h2 className="text-2xl font-bold">Simple Matching</h2>
              <p className="mt-1 text-sm text-slate-500">
                Matching property for Ali.
              </p>
            </div>

            <div className="max-w-2xl">
              <LeadCard lead={selectedLead} />

              <div className="mt-4 rounded-xl border border-green-200 bg-white p-5 shadow-sm">
                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-green-700">
                  Matching Property
                </p>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      5 Marla House
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      DC Colony
                    </p>
                    <p className="mt-2 text-sm font-semibold text-slate-800">
                      Price: PKR 78 Lakh
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      alert("Matching property selected for Ali.")
                    }
                    className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
                  >
                    Show to Customer
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
