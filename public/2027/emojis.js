// Una lista positiva también limita lo que se ve mientras giran los rodillos.
export const emojis = [
  "🥰 😎 🤩 🥳 😊 🤗 😋 😍 😉 🤠 🥇 🏆 🎉 🎁 🎈 🪩",
  "❤️ 💖 💌 💘 💐 🫶 🤝 🙌 💪 👑 💍 💎 🔑 🧲 🪄 🔮",
  "☀️ 🌙 ⭐ 🌈 🌠 ✨ 🌍 🌊 🌻 🌹 🌸 🌱 🌵 🍀 🌴 🪴",
  "🦋 🐝 🐞 🐶 🐱 🐣 🦊 🐬 🐢 🦄 🦉 🐧 🦩 🐳 🦚 🐾",
  "🧉 ☕ 🍵 🍕 🥐 🍓 🍒 🍉 🍋 🍦 🍰 🍫 🍯 🥑 🥨 🥟",
  "💃 🕺 🪗 🎵 🎤 🎸 🎹 🎧 🎭 🎨 🎬 📸 📚 💡 ✍️ 🎓",
  "✈️ 🚲 🚀 ⛵ 🚂 🧳 🗺️ 🏖️ 🏔️ ⛺ 🏡 🏙️ 🎡 🎢 🛼 🛶",
  "⚽ 🏀 🎾 🏄 🧘 🏊 🎯 🧩 🪁 🎮 🛹 💰 💼 🧵 🧭 🛸",
].flatMap((row) => row.split(" "));

export function draw() {
  const pool = [...emojis];
  return Array.from(
    { length: 4 },
    () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
  );
}
