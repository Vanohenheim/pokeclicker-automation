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
     *        Each entry: [oakItemIndex or multiplierName, displayName, defaultMultiplier, settingPrefix]
     */
    static HacksList = [
        [0, "Catch rate", 10, "CatchRate"],
        ["shiny", "Shiny chance", 10, "ShinyChance"],
        ["roaming", "Roaming chance", 10, "RoamingChance"],
        ["exp", "Experience", 10, "Experience"],
        [4, "Egg step", 10, "EggStep"],
        ["money", "Money", 50, "Money"],
        ["dungeonToken", "Dungeon token", 50, "DungeonToken"],
        ["clickAttack", "Click attack", 100, "ClickAttack"],
        ["pokemonAttack", "Pokemon attack", 100, "PokemonAttack"],
        [4, "Berry growth", 100, "BerryGrowth"],
        [8, "Berry mutation", 100, "BerryMutation"],
        [9, "Berry replant", 100, "BerryReplant"],
        [7, "Mine energy", 100, "MineEnergy"],
        [10, "Mine damage", 100, "MineDamage"],
        [11, "Mine award", 100, "MineAward"]
    ];

    static getSettingId(settingPrefix) { return `Hacks-${settingPrefix}-Enabled`; }
    static getValueSettingId(settingPrefix) { return `Hacks-${settingPrefix}-Value`; }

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
            // Register multiplier bonuses now that the game is fully loaded
            try
            {
                for (const hack of this.HacksList)
                {
                    this.__internal__registerMultiplierBonus(hack);
                }
            }
            catch (e)
            {
                console.error("[AutomationHacks] Failed to register multiplier bonuses:", e);
            }
            this.__internal__restoreState();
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
     * @brief Builds the hacks menu with master switch
     */
    static __internal__buildMenu()
    {
        this.__internal__hacksContainer = document.createElement("div");
        Automation.Menu.AutomationButtonsDiv.appendChild(this.__internal__hacksContainer);

        Automation.Menu.addSeparator(this.__internal__hacksContainer);

        const hacksTooltip = "Master switch for all hacks\n"
                           + "Off = all hacks disabled and individual toggles locked\n"
                           + "On = individual toggles are unlocked (hacks not auto-activated)";
        const hacksButton =
            Automation.Menu.addAutomationButton("Hacks", this.Settings.FeatureEnabled, hacksTooltip, this.__internal__hacksContainer);
        hacksButton.addEventListener("click", this.toggleAllHacks.bind(this), false);

        // Build the settings panel
        const panel = Automation.Menu.addSettingPanel(hacksButton.parentElement.parentElement);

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
                gap: 4px;
            }
            .hack-row input {
                width: 35px !important;
                text-align: center;
                padding: 0 2px !important;
                font-size: 0.8em !important;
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
     * @brief Builds a compact hack row
     */
    static __internal__buildHackRow(hack, parent)
    {
        const [itemIndex, displayName, defaultMultiplier, settingPrefix] = hack;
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

        // Value input
        const valueInput = Automation.Menu.createTextInputElement(4, "[0-9]");
        valueInput.innerHTML = Automation.Utils.LocalStorage.getValue(valueSettingId) || defaultMultiplier;
        valueInput.oninput = function()
        {
            const value = parseInt(valueInput.innerText) || defaultMultiplier;
            Automation.Utils.LocalStorage.setValue(valueSettingId, value);
            if (Automation.Utils.LocalStorage.getValue(enabledSettingId) === "true"
                && Automation.Utils.LocalStorage.getValue(this.Settings.FeatureEnabled) === "true")
            {
                this.__internal__applyHack(hack, true);
            }
        }.bind(this);
        controls.appendChild(document.createTextNode("x"));
        controls.appendChild(valueInput);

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
     * @brief Internal state for each multiplier-based hack.
     *        A single bonus function is registered per hack at build time,
     *        and this state is updated on toggle instead of adding new bonuses.
     */
    static __internal__hackStates = new Map();

    /**
     * @brief Applies or reverts a hack with its configured multiplier value
     */
    static __internal__applyHack(hack, enable)
    {
        const [itemIndex, , defaultMultiplier, settingPrefix] = hack;
        const customValue = parseInt(Automation.Utils.LocalStorage.getValue(this.getValueSettingId(settingPrefix))) || defaultMultiplier;

        if ((itemIndex === 0) || (typeof itemIndex === 'number' && itemIndex > 8))
        {
            // Oak items hacks: direct SET (works correctly)
            const oakItem = App.game.oakItems.itemList[itemIndex];
            if (oakItem)
            {
                if (enable)
                {
                    oakItem.bonusList = [customValue, customValue, customValue, customValue, customValue, customValue];
                    oakItem.inactiveBonus = customValue;
                }
                else
                {
                    oakItem.bonusList = [10, 10, 10, 10, 10, 10];
                    oakItem.inactiveBonus = 10;
                }
            }
        }
        else
        {
            // Multiplier hacks: update internal state, single bonus function reads it
            const state = this.__internal__hackStates.get(settingPrefix);
            if (state)
            {
                state.enabled = enable;
                state.value = customValue;
            }
            // If state not found (bonus not registered), silently ignore
        }
    }

    /**
     * @brief Registers a single bonus function for a multiplier hack.
     *        Called once at build time. The bonus reads from __internal__hackStates.
     */
    static __internal__registerMultiplierBonus(hack)
    {
        const [itemIndex, , defaultMultiplier, settingPrefix] = hack;

        // Skip oak item hacks
        if ((itemIndex === 0) || (typeof itemIndex === 'number' && itemIndex > 8))
        {
            return;
        }

        // Skip if game multiplier is not available
        if (typeof App === 'undefined' || !App.game || !App.game.multiplier)
        {
            return;
        }

        // Initialize state
        this.__internal__hackStates.set(settingPrefix, { enabled: false, value: defaultMultiplier });

        // Register a single bonus that reads from state
        try
        {
            App.game.multiplier.addBonus(itemIndex, () =>
            {
                const state = this.__internal__hackStates.get(settingPrefix);
                return state && state.enabled ? state.value : 1;
            });
        }
        catch (e)
        {
            console.error(`[AutomationHacks] Failed to register bonus for ${settingPrefix}:`, e);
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
