(() => {
  const tooltipEl = document.getElementById("shared-tooltip");
  const tooltipContent = tooltipEl.querySelector(".tooltip-content");
  const tooltipArrow = tooltipEl.querySelector(".tooltip-arrow");

  const popoverEl = document.getElementById("shared-popover");
  const popoverTitle = document.getElementById("popover-title");
  const popoverText = document.getElementById("popover-text");
  const popoverLink = document.getElementById("popover-link");
  const popoverClose = document.getElementById("popover-close");
  const popoverArrow = popoverEl.querySelector(".popover-arrow");

  let activeTooltipTarget = null;
  let showTimer = null;
  let activePopoverTrigger = null;

  const GAP = 10;
  const VIEWPORT_PADDING = 8;

  document.querySelectorAll("[data-tooltip]").forEach((el) => {
    if (!el.hasAttribute("tabindex") && el.tagName !== "BUTTON" && el.tagName !== "A") {
      el.setAttribute("tabindex", "0");
    }
  });

  function positionFloatingElement(target, floatingEl, arrowEl, preferredSide = "top") {
    const targetRect = target.getBoundingClientRect();
    const floatRect = floatingEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const space = {
      top: targetRect.top - VIEWPORT_PADDING,
      bottom: vh - targetRect.bottom - VIEWPORT_PADDING,
      left: targetRect.left - VIEWPORT_PADDING,
      right: vw - targetRect.right - VIEWPORT_PADDING,
    };

    const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" };
    const allSides = ["top", "bottom", "left", "right"];

    const order = [
      preferredSide,
      opposite[preferredSide],
      ...allSides.filter((s) => s !== preferredSide && s !== opposite[preferredSide]),
    ];

    let chosenSide = order.find((side) => {
      if (side === "top" || side === "bottom") {
        return space[side] >= floatRect.height + GAP;
      }
      return space[side] >= floatRect.width + GAP;
    });

    if (!chosenSide) {
      chosenSide = allSides.reduce((best, side) => (space[side] > space[best] ? side : best), preferredSide);
    }

    let top = 0;
    let left = 0;

    switch (chosenSide) {
      case "top":
        top = targetRect.top - floatRect.height - GAP;
        left = targetRect.left + targetRect.width / 2 - floatRect.width / 2;
        break;
      case "bottom":
        top = targetRect.bottom + GAP;
        left = targetRect.left + targetRect.width / 2 - floatRect.width / 2;
        break;
      case "left":
        top = targetRect.top + targetRect.height / 2 - floatRect.height / 2;
        left = targetRect.left - floatRect.width - GAP;
        break;
      case "right":
        top = targetRect.top + targetRect.height / 2 - floatRect.height / 2;
        left = targetRect.right + GAP;
        break;
    }

    left = Math.max(VIEWPORT_PADDING, Math.min(left, vw - floatRect.width - VIEWPORT_PADDING));
    top = Math.max(VIEWPORT_PADDING, Math.min(top, vh - floatRect.height - VIEWPORT_PADDING));

    floatingEl.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;

    const arrowSize = arrowEl.offsetWidth || 10;
    const halfArrow = arrowSize / 2;
    arrowEl.style.top = "";
    arrowEl.style.bottom = "";
    arrowEl.style.left = "";
    arrowEl.style.right = "";

    if (chosenSide === "top" || chosenSide === "bottom") {
      const targetCenterX = targetRect.left + targetRect.width / 2;
      const clampedArrowX = Math.max(12, Math.min(targetCenterX - left - halfArrow, floatRect.width - 12 - arrowSize));
      arrowEl.style.left = `${clampedArrowX}px`;
      if (chosenSide === "top") {
        arrowEl.style.bottom = `-${halfArrow}px`;
        arrowEl.style.transform = "rotate(225deg)";
      } else {
        arrowEl.style.top = `-${halfArrow}px`;
        arrowEl.style.transform = "rotate(45deg)";
      }
    } else {
      const targetCenterY = targetRect.top + targetRect.height / 2;
      const clampedArrowY = Math.max(12, Math.min(targetCenterY - top - halfArrow, floatRect.height - 12 - arrowSize));
      arrowEl.style.top = `${clampedArrowY}px`;
      if (chosenSide === "left") {
        arrowEl.style.right = `-${halfArrow}px`;
        arrowEl.style.transform = "rotate(135deg)";
      } else {
        arrowEl.style.left = `-${halfArrow}px`;
        arrowEl.style.transform = "rotate(-45deg)";
      }
    }
  }

  function showTooltip(target) {
    const text = target.getAttribute("data-tooltip");
    if (!text) return;

    if (activeTooltipTarget && activeTooltipTarget !== target) {
      activeTooltipTarget.removeAttribute("aria-describedby");
    }

    activeTooltipTarget = target;
    tooltipContent.textContent = text;
    target.setAttribute("aria-describedby", "shared-tooltip");
    tooltipEl.setAttribute("aria-hidden", "false");

    const preferred = target.getAttribute("data-placement") || "top";
    positionFloatingElement(target, tooltipEl, tooltipArrow, preferred);
    tooltipEl.classList.add("visible");
  }

  function hideTooltip() {
    clearTimeout(showTimer);
    if (activeTooltipTarget) {
      activeTooltipTarget.removeAttribute("aria-describedby");
      activeTooltipTarget = null;
    }
    tooltipEl.classList.remove("visible");
    tooltipEl.setAttribute("aria-hidden", "true");
  }

  document.addEventListener("mouseover", (e) => {
    const target = e.target.closest("[data-tooltip]");
    if (!target || target === activeTooltipTarget) return;

    clearTimeout(showTimer);
    showTimer = setTimeout(() => showTooltip(target), 200);
  });

  document.addEventListener("mouseout", (e) => {
    const target = e.target.closest("[data-tooltip]");
    if (!target) return;
    if (e.relatedTarget && target.contains(e.relatedTarget)) return;
    hideTooltip();
  });

  document.addEventListener("focusin", (e) => {
    const target = e.target.closest("[data-tooltip]");
    if (!target) return;
    clearTimeout(showTimer);
    showTooltip(target);
  });

  document.addEventListener("focusout", (e) => {
    const target = e.target.closest("[data-tooltip]");
    if (target) hideTooltip();
  });

  window.addEventListener("scroll", () => {
    if (activeTooltipTarget) hideTooltip();
    if (activePopoverTrigger) closePopover();
  }, true);

  window.addEventListener("resize", () => {
    if (activeTooltipTarget) hideTooltip();
    if (activePopoverTrigger) closePopover();
  });

  function openPopover(trigger) {
    hideTooltip();

    if (activePopoverTrigger === trigger) {
      closePopover();
      return;
    }

    activePopoverTrigger = trigger;
    popoverTitle.textContent = trigger.getAttribute("data-popover-title") || "Details";
    popoverText.textContent = trigger.getAttribute("data-popover-content") || "";
    popoverLink.href = trigger.getAttribute("data-popover-link") || "#";

    popoverEl.hidden = false;
    trigger.setAttribute("aria-expanded", "true");

    const preferred = trigger.getAttribute("data-placement") || "bottom";
    positionFloatingElement(trigger, popoverEl, popoverArrow, preferred);

    popoverClose.focus();
  }

  function closePopover() {
    if (!activePopoverTrigger) return;
    const triggerToRestore = activePopoverTrigger;
    triggerToRestore.removeAttribute("aria-expanded");
    popoverEl.hidden = true;
    activePopoverTrigger = null;
    triggerToRestore.focus();
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-popover-title]");
    if (trigger) {
      openPopover(trigger);
      return;
    }

    if (activePopoverTrigger && !popoverEl.contains(e.target)) {
      closePopover();
    }
  });

  popoverClose.addEventListener("click", closePopover);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (activeTooltipTarget) hideTooltip();
      if (activePopoverTrigger) closePopover();
    }
  });
})();