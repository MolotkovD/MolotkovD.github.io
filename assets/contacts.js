const channels = [
  { label: "Электронная почта", value: "molotkovdaniils@yandex.ru", href: "mailto:molotkovdaniils@yandex.ru" },
  { label: "Telegram", value: "@MolotkovD", href: "https://t.me/MolotkovD" },
  { label: "GitHub", value: "@MolotkovD", href: "https://github.com/MolotkovD" },
  { label: "Личный блог", value: "Молот. Мысли вслух", href: "https://t.me/molotcow" }
];

export function ContactSection({ runtime: { jsx, jsxs } }) {
  return jsxs("section", {
    className: "shell work contacts",
    id: "contacts",
    // The target does not exist until React mounts on direct hash navigation.
    ref: (element) => {
      if (element && window.location.hash === "#contacts") {
        requestAnimationFrame(() => element.scrollIntoView({ block: "start", behavior: "instant" }));
      }
    },
    "aria-labelledby": "contacts-title",
    children: [
      jsxs("h2", {
        id: "contacts-title",
        children: ["Контакты", jsx("span", { "aria-hidden": true, children: "." })]
      }),
      jsxs("div", {
        className: "contacts__layout",
        children: [
          jsxs("div", {
            className: "contacts__profile",
            children: [
              jsx("h3", { children: "Молотков Даниил Алексеевич" }),
              jsx("p", { className: "contacts__role", children: "Ведущий программист, преподаватель СПО" }),
              jsx("p", { className: "contacts__location", children: "Сочи, Россия" })
            ]
          }),
          jsx("div", {
            className: "contacts__grid",
            children: channels.map(({ label, value, href }) =>
              jsxs("a", {
                className: "contacts__card",
                href,
                children: [
                  jsxs("div", {
                    children: [
                      jsx("span", { className: "contacts__label", children: label }),
                      jsx("span", { className: "contacts__value", children: value })
                    ]
                  }),
                  jsx("span", { className: "contacts__arrow", "aria-hidden": true, children: "↗" })
                ]
              }, label)
            )
          })
        ]
      })
    ]
  });
}
