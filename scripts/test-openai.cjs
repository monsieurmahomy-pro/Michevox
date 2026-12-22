require("dotenv").config();

const key = process.env.OPENAI_API_KEY?.trim();
console.log("OPENAI_API_KEY present:", Boolean(key));
console.log("OPENAI_API_KEY length:", key?.length ?? 0);

async function main() {
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: "Dis bonjour en une phrase." }],
        max_tokens: 30,
      }),
    });
    const data = await res.json();
    console.log("HTTP status:", res.status);
    if (!res.ok) {
      console.log("API error:", data.error?.message ?? JSON.stringify(data).slice(0, 400));
      process.exit(1);
    }
    console.log("Reply:", data.choices?.[0]?.message?.content);
  } catch (error) {
    console.error("Fetch error:", error instanceof Error ? error.message : error);
    if (error instanceof Error && error.cause) {
      console.error("Cause:", error.cause);
    }
    process.exit(1);
  }
}

main();
