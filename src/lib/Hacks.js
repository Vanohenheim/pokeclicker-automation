/**
 * @class The AutomationHacks regroups the 'Hacks' functionalities
 *
 * @note These features modify the game mechanics to give the player an advantage.
 *       Use them at your own risk.
 */
class AutomationHacks
{
    static Settings = {
                          FeatureEnabled: "Hacks-Enabled",
                          CatchRate: "Hacks-CatchRate",
                          ShinyChance: "Hacks-ShinyChance",
                          RoamingChance: "Hacks-RoamingChance",
                          Experience: "Hacks-Experience",
                          EggStep: "Hacks-EggStep",
                          Money: "Hacks-Money",
                          DungeonToken: "Hacks-DungeonToken",
                          ClickAttack: "Hacks-ClickAttack",
                          PokemonAttack: "Hacks-PokemonAttack",
                          BerryGrowth: "Hacks-BerryGrowth",
                          BerryMutation: "Hacks-BerryMutation",
                          BerryReplant: "Hacks-BerryReplant",
                          MineEnergy: "Hacks-MineEnergy",
                          MineDamage: "Hacks-MineDamage",
                          MineAward: "Hacks-MineAward"
                      };

    /**
     * @brief Hacks definition table organized by category
     *        Each entry: [oakItemIndex or multiplierName, displayName, multiplier, settingId]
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
     * @brief Builds the menu
     *
     * @param initStep: The current automation init step
     */
    static initialize(initStep)
    {
        if (initStep == Automation.InitSteps.BuildMenu)
        {
            this.__internal__buildMenu();
        }
        else if (initStep == Automation.InitSteps.Finalize)
        {
            // Restore previous session state
            this.__internal__restoreState();
        }
    }

    /**
     * @brief Builds the hacks menu (following the Hatchery pattern)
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
                           + "Each hack can be individually enabled/disabled";
        const hacksButton =
            Automation.Menu.addAutomationButton("Hacks", this.Settings.FeatureEnabled, hacksTooltip, this.__internal__hacksContainer);
        hacksButton.addEventListener("click", this.toggleAllHacks.bind(this), false);

        // Build advanced settings panel (like Hatchery)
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
                const [itemIndex, displayName, multiplier, settingName] = hack;
                const settingId = this.Settings[settingName];

                const tooltip = `Multiplies ${displayName.toLowerCase()} by x${multiplier}`
                              + Automation.Menu.TooltipSeparator
                              + "When disabled, reverts to normal game value";

                Automation.Menu.addLabeledAdvancedSettingsToggleButton(
                    `${displayName} (x${multiplier})`,
                    settingId,
                    tooltip,
                    categoryContainer
                );
            }
        }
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
            const [, , , settingName] = hack;
            const settingId = this.Settings[settingName];
            Automation.Utils.LocalStorage.setValue(settingId, enable);
            this.__internal__applyHack(hack, enable);

            // Update the toggle button visual state
            const toggleButton = document.getElementById(settingId);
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
            const [, , , settingName] = hack;
            const settingId = this.Settings[settingName];
            const isEnabled = Automation.Utils.LocalStorage.getValue(settingId) === "true";
            if (isEnabled)
            {
                this.__internal__applyHack(hack, true);
            }
        }
    }

    /**
     * @brief Applies or reverts a hack
     *
     * @param hack: The hack definition [itemIndex, displayName, multiplier, settingName]
     * @param enable: True to apply the hack, false to revert it
     */
    static __internal__applyHack(hack, enable)
    {
        const [itemIndex, displayName, multiplier, settingName] = hack;
        const multiplierValue = enable ? multiplier : 1;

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
