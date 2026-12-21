/**
 * @class The AutomationHacks regroups the 'Hacks' functionalities
 *
 * @note These features modify the game mechanics to give the player an advantage.
 *       Use them at your own risk.
 *
 * @note The hacks panel is displayed as a card in the main game interface,
 *       similar to the original PokeClicker Hacks userscript.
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
            this.__internal__buildPanel();
        }
        else if (initStep == Automation.InitSteps.Finalize)
        {
            // Restore previous session state
            this.__internal__restoreState();
        }
    }

    /**
     * @brief Builds the hacks panel as a card in the main game interface
     */
    static __internal__buildPanel()
    {
        // Create the main container (col-lg-2 like the original script)
        const hackCol = document.createElement("div");
        hackCol.className = "col-lg-2 order-lg-first";
        hackCol.id = "automationHacksContainer";

        // Build the card HTML
        let html = `
        <div class="card border-secondary mb-3">
            <div class="card-header p-0" data-toggle="collapse" href="#automationHackBody" aria-expanded="true" style="cursor: pointer;">
                <span>⚠️ Hacks ⚠️</span>
            </div>
            <div id="automationHackBody" class="card-body show p-0">
                <table class="table table-bordered m-0" style="font-size: 0.825rem;">
        `;

        // Add each hack row
        for (const hack of this.HacksList)
        {
            const [itemIndex, displayName, multiplier, settingName] = hack;
            const settingId = this.Settings[settingName];
            const isEnabled = Automation.Utils.LocalStorage.getValue(settingId) === "true";

            html += `
            <tr>
                <td colspan="2" style="padding: 0.25rem; text-align: left;">${displayName} (x${multiplier})</td>
                <td style="width: 2rem; text-align: center;">
                    <span id="${settingId}" class="automation-toggle-button" checked="${isEnabled}" style="cursor: pointer;"></span>
                </td>
            </tr>
            `;
        }

        html += `
                </table>
            </div>
        </div>
        `;

        hackCol.innerHTML = html;

        // Add the panel to the main game container
        const mainContainer = document.querySelector(".justify-content-lg-center");
        if (mainContainer)
        {
            mainContainer.prepend(hackCol);
        }
        else
        {
            // Fallback: add to body if main container not found
            document.body.prepend(hackCol);
        }

        // Attach event listeners to toggle buttons
        this.__internal__attachToggleListeners();

        // Apply saved states
        this.__internal__applySavedStates();
    }

    /**
     * @brief Attaches click event listeners to all toggle buttons
     */
    static __internal__attachToggleListeners()
    {
        for (const hack of this.HacksList)
        {
            const [, , , settingName] = hack;
            const settingId = this.Settings[settingName];
            const toggleButton = document.getElementById(settingId);

            if (toggleButton)
            {
                toggleButton.onclick = function()
                {
                    const isChecked = toggleButton.getAttribute("checked") == "true";
                    const newState = !isChecked;
                    toggleButton.setAttribute("checked", newState ? "true" : "false");
                    Automation.Utils.LocalStorage.setValue(settingId, newState);
                    this.__internal__applyHack(hack, newState);
                }.bind(this);
            }
        }
    }

    /**
     * @brief Applies all saved hack states from local storage
     */
    static __internal__applySavedStates()
    {
        for (const hack of this.HacksList)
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
     * @brief Restores the hacks state from local storage
     */
    static __internal__restoreState()
    {
        this.__internal__applySavedStates();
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
