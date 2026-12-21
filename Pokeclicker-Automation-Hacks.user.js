// ==UserScript==
// @name         Pokeclicker Automation v2 (with Hacks)
// @namespace    https://github.com/iShadowFrost/pokeclicker-automation/
// @version      0.4
// @description  Automation for pokeclicker.com - Fork with Hacks component
// @author       GARCIN David (original), iShadowFrost (fork)
// @match        https://www.pokeclicker.com
// @icon         https://www.google.com/s2/favicons?sz=64&domain=pokeclicker.com
// @grant        none
// @updateURL    https://raw.githubusercontent.com/iShadowFrost/pokeclicker-automation/master/Pokeclicker-Automation-Hacks.user.js
// @downloadURL  https://raw.githubusercontent.com/iShadowFrost/pokeclicker-automation/master/Pokeclicker-Automation-Hacks.user.js
// ==/UserScript==

// Load from iShadowFrost fork, master branch (updated)
var releaseLabel = "master";

// Set this to true if you want no feature to be enabled by default
var disableFeaturesByDefault = false;

// Set this to true if you want no setting to be enabled by default
var disableSettingsByDefault = false;

var pokeclickerAutomationReleaseUrl = "https://raw.githubusercontent.com/iShadowFrost/pokeclicker-automation/" + releaseLabel + "/";

// Github only serves plain-text so we can't load it as a script object directly
let xmlhttp = new XMLHttpRequest();
xmlhttp.onreadystatechange = function()
    {
        if ((xmlhttp.readyState == 4) && (xmlhttp.status == 200))
        {
            // Store the content into a script div
            var script = document.createElement('script');
            script.innerHTML = xmlhttp.responseText;
            script.id = "pokeclicker-automation-component-loader";
            document.head.appendChild(script);

            AutomationComponentLoader.loadFromUrl(pokeclickerAutomationReleaseUrl, disableFeaturesByDefault, disableSettingsByDefault);
        }
    }

// Download the content
xmlhttp.open("GET", pokeclickerAutomationReleaseUrl + "src/ComponentLoader.js", true);
xmlhttp.send();
