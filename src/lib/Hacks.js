/**
 * @class The AutomationHacks regroups the 'Hacks' functionalities
 *
 * @note These features modify the game mechanics to give the player an advantage.
 *       Use them at your own risk.
 */
class AutomationHacks
{
    static Settings = {
                          FeatureEnabled: "Hacks-Enabled"
                      };

    /**
     * @brief Hacks definition table
     *        Each entry: [key, displayName, defaultMultiplier, settingPrefix, isOakItem]
     *        - key: oak item index (number) or multiplier type (string)
     *        - isOakItem: true → uses App.game.oakItems.itemList[key]
     *                     false → affects App.game.multiplier.getBonus(key)
     */
    static HacksList = [
        [0, "Catch rate", 10, "CatchRate", true],
        ["shiny", "Shiny chance", 10, "ShinyChance", false],
        ["roaming", "Roaming chance", 10, "RoamingChance", false],
        ["exp", "Experience", 10, "Experience", false],
        ["eggStep", "Egg step", 10, "EggStep", false],
        ["money", "Money", 50, "Money", false],
        ["dungeonToken", "Dungeon token", 50, "DungeonToken", false],
        ["clickAttack", "Click attack", 100, "ClickAttack", false],
        ["pokemonAttack", "Pokemon attack", 100, "PokemonAttack", false],
        [4, "Berry growth", 100, "BerryGrowth", true],
        [8, "Berry mutation", 100, "BerryMutation", true],
        [9, "Berry replant", 100, "BerryReplant", true],
        [7, "Mine energy", 100, "MineEnergy", true],
        [10, "Mine damage", 100, "MineDamage", true]
    ];

    /**
     * @brief Maps game multiplier type strings to setting prefixes
     */
    static TypeToSettingPrefix = {
        "shiny": "ShinyChance",
        "roaming": "RoamingChance",
        "exp": "Experience",
        "eggStep": "EggStep",
        "money": "Money",
        "dungeonToken": "DungeonToken",
        "clickAttack": "ClickAttack",
        "pokemonAttack": "PokemonAttack"
    };

    static getSettingId(settingPrefix) { return `Hacks-${settingPrefix}-Enabled`; }
    static getValueSettingId(settingPrefix) { return `Hacks-${settingPrefix}-Value`; }

    /**
     * @brief Internal state for each multiplier-based hack.
     */
    static __internal__hackStates = new Map();

    /**
     * @brief Original oak item values saved at finalize for proper restoration.
     */
    static __internal__originalOakValues = new Map();

    /**
     * @brief Prevents double finalization which would save hacked values as "originals".
     */
    static __internal__finalized = false;

    /**
     * @brief Interval watching for multiplier instance changes to re-apply the wrapper.
     */
    static __internal__watcher = null;

    /**
     * @brief Debug logging flag. Set to true to enable verbose console output.
     */
    static __internal__debug = false;

    static __internal__log(...args)
    {
        if (this.__internal__debug) console.log(...args);
    }

    /**
     * @brief Builds the menu
     *
     * @param initStep: The current automation init step
     */
    static initialize(initStep)
    {
        if (initStep == Automation.InitSteps.BuildMenu)
        {
            this.__internal__setDefaultValues();
            this.__internal__buildMenu();
        }
        else if (initStep == Automation.InitSteps.Finalize)
        {
            this.__internal__finalize();
        }
    }

    static __internal__setDefaultValues()
    {
        for (const hack of this.HacksList)
        {
            const [, , defaultMultiplier, settingPrefix] = hack;
            Automation.Utils.LocalStorage.setDefaultValue(this.getSettingId(settingPrefix), false);
            Automation.Utils.LocalStorage.setDefaultValue(this.getValueSettingId(settingPrefix), defaultMultiplier);
        }
    }

    /**
     * @brief Finalize step: save oak originals, apply getBonus wrapper, restore state
     */
    static __internal__finalize()
    {
        if (this.__internal__finalized)
        {
            return;
        }
        this.__internal__finalized = true;

        this.__internal__log("[AutomationHacks] Finalize — setting up hacks...");

        for (const hack of this.HacksList)
        {
            const [key, displayName, , settingPrefix, isOakItem] = hack;

            if (isOakItem)
            {
                try
                {
                    const oakItem = App.game.oakItems.itemList[key];
                    if (oakItem)
                    {
                        this.__internal__originalOakValues.set(settingPrefix, {
                            bonusList: [...oakItem.bonusList],
                            inactiveBonus: oakItem.inactiveBonus
                        });
                        this.__internal__log(`[AutomationHacks] ✓ ${displayName}: oak itemList[${key}] found`);
                    }
                    else
                    {
                        console.warn(`[AutomationHacks] ✗ ${displayName}: oak itemList[${key}] NOT FOUND`);
                    }
                }
                catch (e)
                {
                    console.error(`[AutomationHacks] ✗ ${displayName}: error saving oak item`, e);
                }
            }
            else
            {
                // Initialize state for multiplier hacks
                const [, , defaultMultiplier] = hack;
                this.__internal__hackStates.set(settingPrefix, { enabled: false, value: defaultMultiplier });
            }
        }

        this.__internal__applyGetBonusWrapper();
        this.__internal__restoreState();
    }

    /**
     * @brief Overrides getBonus on all multiplier instances to apply hack multipliers.
     *        This is more robust than addBonus because it intercepts the call directly.
     *        A watcher re-applies the wrapper if the multiplier instance is recreated.
     */
    static __internal__applyGetBonusWrapper()
    {
        const instances = new Set();
        if (App.game?.multiplier) instances.add(App.game.multiplier);
        if (App.game?.party?.multiplier) instances.add(App.game.party.multiplier);

        for (const mult of instances)
        {
            if (mult.__automationHacksWrapped)
            {
                continue;
            }
            mult.__automationHacksWrapped = true;

            const originalGetBonus = mult.getBonus.bind(mult);
            mult.getBonus = function(type, useBonus)
            {
                const result = originalGetBonus(type, useBonus);
                const prefix = AutomationHacks.TypeToSettingPrefix[type];
                if (prefix)
                {
                    const state = AutomationHacks.__internal__hackStates.get(prefix);
                    if (state && state.enabled)
                    {
                        return result * state.value;
                    }
                }
                return result;
            };

            this.__internal__log("[AutomationHacks] ✓ getBonus wrapper applied to multiplier instance");
        }

        if (instances.size === 0)
        {
            console.warn("[AutomationHacks] ✗ No multiplier instance found to wrap");
        }

        // Start a watcher to re-apply the wrapper if the multiplier instance is recreated
        if (this.__internal__watcher === null)
        {
            this.__internal__watcher = setInterval(() => this.__internal__applyGetBonusWrapper(), 5000);
        }
    }

    /**
     * @brief Builds the hacks menu with master switch
     */
    static __internal__buildMenu()
    {
        this.__internal__hacksContainer = document.createElement("div");
        Automation.Menu.AutomationButtonsDiv.appendChild(this.__internal__hacksContainer);

        Automation.Menu.addSeparator(this.__internal__hacksContainer);

        const hacksTooltip = "Master switch for all hacks\n"
                           + "Off = all hacks disabled at game level\n"
                           + "On = each hack follows its individual toggle";
        const hacksButton =
            Automation.Menu.addAutomationButton("Hacks", this.Settings.FeatureEnabled, hacksTooltip, this.__internal__hacksContainer);
        hacksButton.addEventListener("click", this.toggleAllHacks.bind(this), false);

        // Build the settings panel (like Hatchery / Auto Shop advanced settings)
        const panel = Automation.Menu.addSettingPanel(hacksButton.parentElement.parentElement);

        const titleDiv = Automation.Menu.createTitleElement("Hacks advanced settings");
        titleDiv.style.marginBottom = "10px";
        panel.appendChild(titleDiv);

        // Compact style for the hacks list
        const style = document.createElement('style');
        style.textContent = `
            .hack-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 2px 8px;
                font-size: 0.8em;
            }
            .hack-row label {
                flex: 1;
                margin-right: 8px;
            }
            .hack-row .hack-controls {
                display: flex;
                align-items: center;
                gap: 3px;
            }
            .hack-row input {
                width: 35px !important;
                text-align: center;
                padding: 0 2px !important;
                font-size: 0.8em !important;
            }
            .hack-row .hack-step-btn {
                cursor: pointer;
                user-select: none;
                width: 16px;
                height: 16px;
                line-height: 14px;
                text-align: center;
                border: 1px solid #aaaaaa;
                border-radius: 3px;
                background-color: #444444;
                color: #eeeeee;
                font-size: 0.8em;
            }
            .hack-row .hack-step-btn:hover {
                background-color: #555555;
            }
            .hack-row.locked {
                opacity: 0.4;
                pointer-events: none;
            }
        `;
        document.head.appendChild(style);

        for (const hack of this.HacksList)
        {
            this.__internal__buildHackRow(hack, panel);
        }

        // Set initial locked state based on master switch
        this.__internal__updateLockState();
    }

    /**
     * @brief Builds a compact hack row with −/+ step buttons and free text input
     */
    static __internal__buildHackRow(hack, parent)
    {
        const [, displayName, defaultMultiplier, settingPrefix] = hack;
        const enabledSettingId = this.getSettingId(settingPrefix);
        const valueSettingId = this.getValueSettingId(settingPrefix);

        const row = document.createElement("div");
        row.className = "hack-row";
        row.id = `hack-row-${settingPrefix}`;

        const label = document.createElement("label");
        label.textContent = displayName;
        row.appendChild(label);

        const controls = document.createElement("span");
        controls.className = "hack-controls";

        // Helper to apply value changes
        const applyValue = function(newValue)
        {
            const clamped = Math.max(0, newValue);
            valueInput.innerHTML = clamped;
            Automation.Utils.LocalStorage.setValue(valueSettingId, clamped);
            const masterOn = Automation.Utils.LocalStorage.getValue(this.Settings.FeatureEnabled) === "true";
            const individualOn = Automation.Utils.LocalStorage.getValue(enabledSettingId) === "true";
            if (masterOn && individualOn)
            {
                this.__internal__applyHack(hack, true);
            }
            this.__internal__log(`[AutomationHacks] ${displayName} value set to ${clamped} (master:${masterOn}, individual:${individualOn})`);
        }.bind(this);

        // − button: subtract the initial (default) multiplier value
        const minusBtn = document.createElement("span");
        minusBtn.className = "hack-step-btn";
        minusBtn.textContent = "−";
        minusBtn.title = `−${defaultMultiplier} (initial value)`;
        minusBtn.onclick = function()
        {
            const parsed = parseInt(valueInput.innerText);
            const current = isNaN(parsed) ? defaultMultiplier : parsed;
            applyValue(current - defaultMultiplier);
        };
        controls.appendChild(minusBtn);

        // Value input (freely editable)
        const valueInput = Automation.Menu.createTextInputElement(4, "[0-9]");
        valueInput.innerHTML = Automation.Utils.LocalStorage.getValue(valueSettingId) || defaultMultiplier;
        valueInput.oninput = function()
        {
            const value = parseInt(valueInput.innerText);
            const clamped = isNaN(value) ? defaultMultiplier : Math.max(0, value);
            Automation.Utils.LocalStorage.setValue(valueSettingId, clamped);
            const masterOn = Automation.Utils.LocalStorage.getValue(this.Settings.FeatureEnabled) === "true";
            const individualOn = Automation.Utils.LocalStorage.getValue(enabledSettingId) === "true";
            if (masterOn && individualOn)
            {
                this.__internal__applyHack(hack, true);
            }
            this.__internal__log(`[AutomationHacks] ${displayName} value set to ${clamped} via input (master:${masterOn}, individual:${individualOn})`);
        }.bind(this);
        controls.appendChild(valueInput);

        // + button: add the initial (default) multiplier value
        const plusBtn = document.createElement("span");
        plusBtn.className = "hack-step-btn";
        plusBtn.textContent = "+";
        plusBtn.title = `+${defaultMultiplier} (initial value)`;
        plusBtn.onclick = function()
        {
            const parsed = parseInt(valueInput.innerText);
            const current = isNaN(parsed) ? defaultMultiplier : parsed;
            applyValue(current + defaultMultiplier);
        };
        controls.appendChild(plusBtn);

        controls.appendChild(document.createTextNode("x"));

        // Toggle
        const toggle = Automation.Menu.addLocalStorageBoundToggleButton(enabledSettingId);
        toggle.onclick = function()
        {
            // Only allow toggle if master switch is On
            if (Automation.Utils.LocalStorage.getValue(this.Settings.FeatureEnabled) !== "true")
            {
                return;
            }
            const isChecked = toggle.getAttribute("checked") == "true";
            const newState = !isChecked;
            toggle.setAttribute("checked", newState ? "true" : "false");
            Automation.Utils.LocalStorage.setValue(enabledSettingId, newState);
            this.__internal__applyHack(hack, newState);
        }.bind(this);
        controls.appendChild(toggle);

        row.appendChild(controls);
        parent.appendChild(row);
    }

    /**
     * @brief Master switch (kill switch behavior):
     *        - Off: disables ALL hacks at game level without changing individual saved states
     *        - On: restores each hack according to its individually saved toggle state
     */
    static toggleAllHacks(enable)
    {
        if ((enable !== true) && (enable !== false))
        {
            enable = (Automation.Utils.LocalStorage.getValue(this.Settings.FeatureEnabled) === "true");
        }

        for (const hack of this.HacksList)
        {
            const [, , , settingPrefix] = hack;
            if (enable)
            {
                // Master ON: restore hack according to its individual saved state
                const individualEnabled = Automation.Utils.LocalStorage.getValue(this.getSettingId(settingPrefix)) === "true";
                this.__internal__applyHack(hack, individualEnabled);
            }
            else
            {
                // Master OFF: force disable at game level, saved states untouched
                this.__internal__applyHack(hack, false);
            }
        }

        this.__internal__updateLockState();
    }

    /**
     * @brief Updates the locked/unlocked visual state of individual hack rows
     */
    static __internal__updateLockState()
    {
        const isMasterOn = Automation.Utils.LocalStorage.getValue(this.Settings.FeatureEnabled) === "true";

        for (const hack of this.HacksList)
        {
            const [, , , settingPrefix] = hack;
            const row = document.getElementById(`hack-row-${settingPrefix}`);
            if (row)
            {
                if (isMasterOn)
                {
                    row.classList.remove("locked");
                }
                else
                {
                    row.classList.add("locked");
                }
            }
        }
    }

    /**
     * @brief Restores the hacks state from local storage
     */
    static __internal__restoreState()
    {
        const isMasterOn = Automation.Utils.LocalStorage.getValue(this.Settings.FeatureEnabled) === "true";

        if (isMasterOn)
        {
            for (const hack of this.HacksList)
            {
                const [, , , settingPrefix] = hack;
                if (Automation.Utils.LocalStorage.getValue(this.getSettingId(settingPrefix)) === "true")
                {
                    this.__internal__applyHack(hack, true);
                }
            }
        }

        this.__internal__updateLockState();
    }

    /**
     * @brief Forces UI refresh after hack value changes.
     *        Private observables may be minified in the online build, so we
     *        also update displayed values directly in the DOM as a reliable fallback.
     */
    static __internal__notifyGameUI()
    {
        try
        {
            if (typeof player !== 'undefined')
            {
                player._region?.valueHasMutated?.();
                player._subregion?.valueHasMutated?.();
            }
        }
        catch (e)
        {
            // Silently ignore
        }
    }

    /**
     * @brief Updates click attack displayed values directly in the DOM.
     *        The game caches displayed values in ko.computed which don't
     *        depend on multiplier.getBonus(), so they don't auto-refresh.
     */
    static __internal__updateClickAttackDisplay()
    {
        try
        {
            if (typeof App === 'undefined' || !App.game?.party)
            {
                return;
            }
            const clickAttack = App.game.party.calculateClickAttack();
            const formatted = clickAttack.toLocaleString('en-US');

            // Find all elements whose data-bind displays calculateClickAttack
            document.querySelectorAll('[data-bind*="calculateClickAttack"]').forEach((el) =>
            {
                el.textContent = formatted;
            });
        }
        catch (e)
        {
            // Silently ignore — DOM update is best-effort
        }
    }

    /**
     * @brief Applies or reverts a hack with its configured multiplier value
     */
    static __internal__applyHack(hack, enable)
    {
        const [key, , defaultMultiplier, settingPrefix, isOakItem] = hack;
        const savedRaw = Automation.Utils.LocalStorage.getValue(this.getValueSettingId(settingPrefix));
        const savedParsed = parseInt(savedRaw);
        const customValue = isNaN(savedParsed) ? defaultMultiplier : Math.max(0, savedParsed);

        if (isOakItem)
        {
            // Oak items hacks: SET bonus values, restore originals when disabled
            const oakItem = App.game.oakItems.itemList[key];
            if (oakItem)
            {
                const original = this.__internal__originalOakValues.get(settingPrefix);
                if (enable)
                {
                    oakItem.bonusList = [customValue, customValue, customValue, customValue, customValue, customValue];
                    oakItem.inactiveBonus = customValue;
                }
                else if (original)
                {
                    oakItem.bonusList = [...original.bonusList];
                    oakItem.inactiveBonus = original.inactiveBonus;
                }
            }
        }
        else
        {
            // Multiplier hacks: update internal state, getBonus wrapper reads it
            const state = this.__internal__hackStates.get(settingPrefix);
            if (state)
            {
                state.enabled = enable;
                state.value = customValue;
                this.__internal__log(`[AutomationHacks] ${settingPrefix}: state updated → enabled=${enable}, value=${customValue}`);
            }
            else
            {
                console.warn(`[AutomationHacks] ${settingPrefix}: state NOT found in hackStates`);
            }
        }

        // Force UI refresh so displayed values update
        this.__internal__notifyGameUI();

        // Only update click attack display when the click attack hack is affected
        if (settingPrefix === "ClickAttack")
        {
            this.__internal__updateClickAttackDisplay();
        }
    }

    static resetAllHacks()
    {
        for (const hack of this.HacksList)
        {
            this.__internal__applyHack(hack, false);
        }
    }

    static __internal__hacksContainer = null;
}
