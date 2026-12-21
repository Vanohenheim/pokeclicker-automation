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
     * @brief Hacks definition table
     *        Each entry: [oakItemIndex or multiplierName, displayName, multiplier, settingId]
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
    }

    /**
     * @brief Builds the hacks menu
     */
    static __internal__buildMenu()
    {
        const container = document.createElement('div');

        // Add a title for the hacks section
        const titleDiv = Automation.Menu.createTitleElement("⚠️ Hacks (Use at your own risk) ⚠️");
        titleDiv.style.marginBottom = "10px";
        container.appendChild(titleDiv);

        // Add each hack as a toggle button
        for (const hack of this.HacksList)
        {
            const [itemIndex, displayName, multiplier, settingName] = hack;
            const settingId = this.Settings[settingName];

            const hackContainer = document.createElement('div');
            hackContainer.style.paddingLeft = "10px";
            hackContainer.style.paddingRight = "10px";
            hackContainer.style.marginBottom = "5px";

            // Add the label
            const label = document.createElement('span');
            label.innerHTML = `${displayName} (x${multiplier}):`;
            label.style.marginRight = "10px";
            hackContainer.appendChild(label);

            // Add the toggle button
            const toggleButton = Automation.Menu.addLocalStorageBoundToggleButton(settingId);
            hackContainer.appendChild(toggleButton);

            // Add the onclick handler
            toggleButton.onclick = function()
            {
                const isChecked = toggleButton.getAttribute("checked") == "true";
                toggleButton.setAttribute("checked", isChecked ? "false" : "true");
                Automation.Utils.LocalStorage.setValue(settingId, !isChecked);
                this.__internal__applyHack(hack, !isChecked);
            }.bind(this);

            container.appendChild(hackContainer);
        }

        Automation.Menu.AutomationButtonsDiv.appendChild(container);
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
        for (const hack of this.HacksList)
        {
            this.__internal__applyHack(hack, false);
        }
    }
}
