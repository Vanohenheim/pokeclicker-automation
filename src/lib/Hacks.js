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
     * @brief Hacks definition table organized by category
     *        Each entry: [oakItemIndex or multiplierName, displayName, defaultMultiplier, settingPrefix]
     */
    static HacksByCategory = {
        "Capture": [
            [0, "Catch rate", 10, "CatchRate"],
            ["shiny", "Shiny chance", 10, "ShinyChance"],
            ["roaming", "Roaming chance", 10, "RoamingChance"]
        ],
        "Progression": [
            ["exp", "Experience", 10, "Experience"],
            [4, "Egg step", 10, "EggStep"]
        ],
        "Economy": [
            ["money", "Money", 50, "Money"],
            ["dungeonToken", "Dungeon token", 50, "DungeonToken"]
        ],
        "Combat": [
            ["clickAttack", "Click attack", 100, "ClickAttack"],
            ["pokemonAttack", "Pokemon attack", 100, "PokemonAttack"]
        ],
        "Farming": [
            [4, "Berry growth", 100, "BerryGrowth"],
            [8, "Berry mutation", 100, "BerryMutation"],
            [9, "Berry replant", 100, "BerryReplant"]
        ],
        "Mining": [
            [7, "Mine energy", 100, "MineEnergy"],
            [10, "Mine damage", 100, "MineDamage"],
            [11, "Mine award", 100, "MineAward"]
        ]
    };

    /**
     * @brief Flat list of all hacks for iteration
     */
    static get AllHacks()
    {
        const result = [];
        for (const category of Object.values(this.HacksByCategory))
        {
            result.push(...category);
        }
        return result;
    }

    /**
     * @brief Gets the setting ID for a hack's enabled state
     */
    static getSettingId(settingPrefix) { return `Hacks-${settingPrefix}-Enabled`; }

    /**
     * @brief Gets the setting ID for a hack's multiplier value
     */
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
            // Restore previous session state
            this.__internal__restoreState();
        }
    }

    /**
     * @brief Sets default values for all hack settings
     */
    static __internal__setDefaultValues()
    {
        for (const hack of this.AllHacks)
        {
            const [, , defaultMultiplier, settingPrefix] = hack;
            Automation.Utils.LocalStorage.setDefaultValue(this.getSettingId(settingPrefix), false);
            Automation.Utils.LocalStorage.setDefaultValue(this.getValueSettingId(settingPrefix), defaultMultiplier);
        }
    }

    /**
     * @brief Builds the hacks menu (following the Hatchery/Shop pattern)
     */
    static __internal__buildMenu()
    {
        // Add the related buttons to the automation menu
        this.__internal__hacksContainer = document.createElement("div");
        Automation.Menu.AutomationButtonsDiv.appendChild(this.__internal__hacksContainer);

        Automation.Menu.addSeparator(this.__internal__hacksContainer);

        const hacksTooltip = "Game mechanics modifiers (use at your own risk)"
                           + Automation.Menu.TooltipSeparator
                           + "Click the arrow to access advanced settings\n"
                           + "Each hack can be individually enabled/disabled\n"
                           + "and its multiplier value can be customized";
        const hacksButton =
            Automation.Menu.addAutomationButton("Hacks", this.Settings.FeatureEnabled, hacksTooltip, this.__internal__hacksContainer);
        hacksButton.addEventListener("click", this.toggleAllHacks.bind(this), false);

        // Build advanced settings panel
        const hacksSettingPanel = Automation.Menu.addSettingPanel(hacksButton.parentElement.parentElement);

        const titleDiv = Automation.Menu.createTitleElement("⚠️ Hacks Settings ⚠️");
        titleDiv.style.marginBottom = "10px";
        hacksSettingPanel.appendChild(titleDiv);

        // Build a category for each hack group
        for (const [categoryName, hacks] of Object.entries(this.HacksByCategory))
        {
            const categoryContainer = Automation.Menu.createSettingCategory(categoryName);
            hacksSettingPanel.appendChild(categoryContainer);

            for (const hack of hacks)
            {
                this.__internal__buildHackRow(hack, categoryContainer);
            }
        }
    }

    /**
     * @brief Builds a single hack row with toggle and value input
     *
     * @param hack: The hack definition [itemIndex, displayName, defaultMultiplier, settingPrefix]
     * @param parent: The parent element to add the row to
     */
    static __internal__buildHackRow(hack, parent)
    {
        const [itemIndex, displayName, defaultMultiplier, settingPrefix] = hack;
        const enabledSettingId = this.getSettingId(settingPrefix);
        const valueSettingId = this.getValueSettingId(settingPrefix);

        // Row container
        const rowContainer = document.createElement("div");
        rowContainer.style.paddingLeft = "10px";
        rowContainer.style.paddingRight = "10px";
        rowContainer.style.marginBottom = "5px";
        rowContainer.style.display = "flex";
        rowContainer.style.alignItems = "center";
        rowContainer.style.justifyContent = "space-between";

        // Label
        const label = document.createElement("span");
        label.innerHTML = displayName;
        label.style.marginRight = "10px";
        rowContainer.appendChild(label);

        // Right side: value input + toggle
        const rightContainer = document.createElement("span");
        rightContainer.style.display = "flex";
        rightContainer.style.alignItems = "center";
        rightContainer.style.gap = "5px";

        // Value input (like Shop's BuyAmount)
        const valueInput = Automation.Menu.createTextInputElement(4, "[0-9]");
        valueInput.innerHTML = Automation.Utils.LocalStorage.getValue(valueSettingId) || defaultMultiplier;
        valueInput.style.width = "40px";
        valueInput.style.textAlign = "center";
        valueInput.style.margin = "0px 4px";

        // Save value on change
        valueInput.oninput = function()
        {
            const value = parseInt(valueInput.innerText) || defaultMultiplier;
            Automation.Utils.LocalStorage.setValue(valueSettingId, value);

            // If hack is enabled, reapply with new value
            const isEnabled = Automation.Utils.LocalStorage.getValue(enabledSettingId) === "true";
            if (isEnabled)
            {
                this.__internal__applyHack(hack, true);
            }
        }.bind(this);

        rightContainer.appendChild(document.createTextNode("x"));
        rightContainer.appendChild(valueInput);

        // Toggle button
        const toggleButton = Automation.Menu.addLocalStorageBoundToggleButton(enabledSettingId);
        toggleButton.onclick = function()
        {
            const isChecked = toggleButton.getAttribute("checked") == "true";
            const newState = !isChecked;
            toggleButton.setAttribute("checked", newState ? "true" : "false");
            Automation.Utils.LocalStorage.setValue(enabledSettingId, newState);
            this.__internal__applyHack(hack, newState);
        }.bind(this);

        rightContainer.appendChild(toggleButton);
        rowContainer.appendChild(rightContainer);
        parent.appendChild(rowContainer);
    }

    /**
     * @brief Toggles all hacks on or off
     *
     * @param enable: [Optional] If a boolean is passed, it will be used to set the right state.
     *                Otherwise, the local storage value will be used
     */
    static toggleAllHacks(enable)
    {
        // If we got the click event, use the button status
        if ((enable !== true) && (enable !== false))
        {
            enable = (Automation.Utils.LocalStorage.getValue(this.Settings.FeatureEnabled) === "true");
        }

        for (const hack of this.AllHacks)
        {
            const [, , , settingPrefix] = hack;
            const enabledSettingId = this.getSettingId(settingPrefix);
            Automation.Utils.LocalStorage.setValue(enabledSettingId, enable);
            this.__internal__applyHack(hack, enable);

            // Update the toggle button visual state
            const toggleButton = document.getElementById(enabledSettingId);
            if (toggleButton)
            {
                toggleButton.setAttribute("checked", enable ? "true" : "false");
            }
        }
    }

    /**
     * @brief Restores the hacks state from local storage
     */
    static __internal__restoreState()
    {
        for (const hack of this.AllHacks)
        {
            const [, , , settingPrefix] = hack;
            const enabledSettingId = this.getSettingId(settingPrefix);
            const isEnabled = Automation.Utils.LocalStorage.getValue(enabledSettingId) === "true";
            if (isEnabled)
            {
                this.__internal__applyHack(hack, true);
            }
        }
    }

    /**
     * @brief Applies or reverts a hack with its configured multiplier value
     *
     * @param hack: The hack definition [itemIndex, displayName, defaultMultiplier, settingPrefix]
     * @param enable: True to apply the hack, false to revert it
     */
    static __internal__applyHack(hack, enable)
    {
        const [itemIndex, displayName, defaultMultiplier, settingPrefix] = hack;
        const valueSettingId = this.getValueSettingId(settingPrefix);
        const customValue = parseInt(Automation.Utils.LocalStorage.getValue(valueSettingId)) || defaultMultiplier;
        const multiplierValue = enable ? customValue : 1;

        // Oak items hacks (index 0 or > 8 in original script)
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
        // Multiplier hacks
        else
        {
            if (enable)
            {
                App.game.multiplier.addBonus(itemIndex, () => multiplierValue);
            }
            else
            {
                App.game.multiplier.addBonus(itemIndex, () => 1);
            }
        }
    }

    /**
     * @brief Restores all hacks to their default state
     */
    static resetAllHacks()
    {
        for (const hack of this.AllHacks)
        {
            this.__internal__applyHack(hack, false);
        }
    }

    static __internal__hacksContainer = null;
}
