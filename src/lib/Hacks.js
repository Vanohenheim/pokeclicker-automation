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
     * @brief Builds a minimalist hacks menu
     */
    static __internal__buildMenu()
    {
        this.__internal__hacksContainer = document.createElement("div");
        Automation.Menu.AutomationButtonsDiv.appendChild(this.__internal__hacksContainer);

        Automation.Menu.addSeparator(this.__internal__hacksContainer);

        // Create a simple title button (no On/Off toggle) that opens the settings panel
        const hacksTitleContainer = document.createElement("div");
        hacksTitleContainer.style.paddingLeft = "10px";
        hacksTitleContainer.style.paddingRight = "10px";
        hacksTitleContainer.style.cursor = "pointer";

        const hacksTitle = document.createElement("span");
        hacksTitle.innerHTML = "Hacks";
        hacksTitle.style.fontWeight = "bold";
        hacksTitleContainer.appendChild(hacksTitle);

        // Add a small arrow indicator
        const arrow = document.createElement("span");
        arrow.innerHTML = " ▶";
        arrow.style.fontSize = "0.8em";
        hacksTitleContainer.appendChild(arrow);

        this.__internal__hacksContainer.appendChild(hacksTitleContainer);

        // Build the settings panel (hidden by default, shown on click)
        const panel = Automation.Menu.addSettingPanel(hacksTitleContainer);

        // Toggle panel visibility on title click
        hacksTitleContainer.onclick = function()
        {
            const placeholder = hacksTitleContainer.querySelector(".automation-setting-placeholder");
            if (placeholder)
            {
                const panelContainer = placeholder.querySelector(".automation-setting-menu-container");
                if (panelContainer)
                {
                    if (panelContainer.hasAttribute("automation-visible"))
                    {
                        panelContainer.removeAttribute("automation-visible");
                        arrow.innerHTML = " ▶";
                    }
                    else
                    {
                        panelContainer.setAttribute("automation-visible", "true");
                        arrow.innerHTML = " ▼";
                    }
                }
            }
        };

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
        `;
        document.head.appendChild(style);

        for (const hack of this.HacksList)
        {
            this.__internal__buildHackRow(hack, panel);
        }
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
            if (Automation.Utils.LocalStorage.getValue(enabledSettingId) === "true")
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

    static toggleAllHacks(enable)
    {
        // If we got the click event, use the button status
        if ((enable !== true) && (enable !== false))
        {
            enable = (Automation.Utils.LocalStorage.getValue(this.Settings.FeatureEnabled) === "true");
        }

        for (const hack of this.HacksList)
        {
            const [, , , settingPrefix] = hack;
            const enabledSettingId = this.getSettingId(settingPrefix);
            Automation.Utils.LocalStorage.setValue(enabledSettingId, enable);
            this.__internal__applyHack(hack, enable);

            const toggleButton = document.getElementById(enabledSettingId);
            if (toggleButton)
            {
                toggleButton.setAttribute("checked", enable ? "true" : "false");
            }
        }
    }

    static __internal__restoreState()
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

    static __internal__applyHack(hack, enable)
    {
        const [itemIndex, , defaultMultiplier, settingPrefix] = hack;
        const customValue = parseInt(Automation.Utils.LocalStorage.getValue(this.getValueSettingId(settingPrefix))) || defaultMultiplier;
        const multiplierValue = enable ? customValue : 1;

        if ((itemIndex === 0) || (typeof itemIndex === 'number' && itemIndex > 8))
        {
            const oakItem = App.game.oakItems.itemList[itemIndex];
            if (oakItem)
            {
                if (enable)
                {
                    oakItem.bonusList = [multiplierValue, multiplierValue, multiplierValue, multiplierValue, multiplierValue, multiplierValue];
                    oakItem.inactiveBonus = multiplierValue;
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
            App.game.multiplier.addBonus(itemIndex, () => multiplierValue);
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
