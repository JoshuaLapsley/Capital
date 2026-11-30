// "How many coins do you want to spend?" (e.g. the Bakery: each coin gives 2 food).
//
// The player picks a number with − and + (or "All"), sees what they'll get, and clicks the button to confirm.
// The server checks the number again, so this only has to be helpful, not secure.

import { useState } from "react";
import type { ExchangeDetails, Send } from "../types";

interface ExchangePromptProps {
  prompt: string;
  details: ExchangeDetails;
  send: Send;
}

export function ExchangePrompt({ prompt, details, send }: ExchangePromptProps) {
  const { give, get, rate, min, max } = details;
  const [amount, setAmount] = useState(min);

  /** Change the amount, keeping it between min and max. */
  function change(newAmount: number) {
    setAmount(Math.max(min, Math.min(max, newAmount)));
  }

  return (
    <div className="choice mine exchange">
      <strong>{prompt}</strong>

      <div className="row">
        <button className="quiet" onClick={() => change(amount - 1)} disabled={amount <= min}>−</button>
        <span className="amount">{amount}</span>
        <button className="quiet" onClick={() => change(amount + 1)} disabled={amount >= max}>+</button>
        <button className="quiet" onClick={() => change(max)} disabled={amount === max}>All ({max})</button>
      </div>

      <button onClick={() => send({ type: "choose", amount })}>
        Spend {amount} {give} → get {amount * rate} {get}
      </button>
    </div>
  );
}
