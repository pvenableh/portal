<template>
    <div id="user-signup" class="uk-width-1-1 uk-flex uk-flex-center uk-flex-middle uk-flex-column uk-margin-remove-top">
        <transition enter-active-class="uk-animation-fade" leave-active-class="uk-animation-fade uk-animation-reverse">
            <div v-show="loading" id="spinner-loader"></div>
        </transition>
        <transition enter-active-class="uk-animation-slide-bottom-small"
            leave-active-class="uk-animation-slide-top-small uk-animation-reverse" mode="out-in">
            <div v-if="response_box && !loading" id="response-box" class="uk-grid" key="1" uk-grid>
                <div class="uk-width-1-1 uk-text-center">
                    <p class="">nvm
                        <link rel="stylesheet" href="style.css">
                        Thank you <span class="bold blue">{{ first_name }}</span>. <br /><br />You successfully registered
                        to be a
                        partner on the Southern Tier Portal!
                    </p>
                    <svg class="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
                        <circle class="checkmark__circle" cx="26" cy="26" r="25" fill="none" />
                        <path class="checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
                    </svg>
                </div>
            </div>
            <div id="user-signup-form" v-else-if="!loading && !response_box" class="" key="2">
                <h5 class="uk-text-center bold red uk-text-uppercase">
                    Complete the form below<span uk-icon="icon: arrow-down;ratio: 1.2"></span>
                </h5>
                <form class="">
                    <div class="uk-margin uk-flex uk-flex-bottom uk-flex-center uk-position-relative input-container">
                        <label class="uk-form-label uk-text-right" for="first_name">First Name</label>

                        <div class="uk-form-controls">
                            <input class="uk-input uk-form-blank" id="first_name" name="first_name" v-model="first_name"
                                type="text" required v-validate="'required'" />
                        </div>
                        <transition name="fade" mode="out-in">
                            <span v-show="errors.has('first_name')" class="error"><span
                                    uk-icon="icon: warning; ratio: 0.7"></span>
                                Required</span>
                        </transition>
                    </div>
                    <div class="uk-margin uk-flex uk-flex-bottom uk-flex-center uk-position-relative input-container">
                        <label class="uk-form-label uk-text-right" for="last_name">Last Name</label>
                        <div class="uk-form-controls">
                            <input class="uk-input uk-form-blank" id="last_name" name="last_name" v-model="last_name"
                                type="text" required v-validate="'required'" />
                        </div>
                        <transition name="fade" mode="out-in">
                            <span v-show="errors.has('last_name')" class="error"><span
                                    uk-icon="icon: warning; ratio: 0.7"></span>
                                Required</span>
                        </transition>
                    </div>
                    <div class="uk-margin uk-flex uk-flex-bottom uk-flex-center uk-position-relative input-container">
                        <label class="uk-form-label uk-text-right" for="email">Email</label>
                        <div class="uk-form-controls">
                            <input class="uk-input uk-form-blank" id="email" type="email" name="email" v-model="email"
                                required placeholder="email@domain.com" v-validate="'required|email|unique'" />
                        </div>
                        <transition name="fade" mode="out-in">
                            <span v-show="errors.has('email')" class="error"><span
                                    uk-icon="icon: warning; ratio: 0.7"></span>
                                {{ errors.first("email") }}</span>
                        </transition>
                    </div>
                    <div class="uk-margin uk-flex uk-flex-bottom uk-flex-center uk-position-relative input-container">
                        <label class="uk-form-label uk-text-right" for="email">Password</label>
                        <div class="uk-form-controls">
                            <input class="uk-input uk-form-blank" id="password" type="password" name="password"
                                v-model="password" required v-validate="'required|min:8|unique'" />
                        </div>
                        <transition name="fade" mode="out-in">
                            <span v-show="errors.has('password')" class="error"><span
                                    uk-icon="icon: warning; ratio: 0.7"></span>
                                {{ errors.first("password") }}</span>
                        </transition>
                    </div>
                    <div class="uk-margin uk-flex uk-flex-bottom uk-flex-center uk-position-relative input-container">
                        <label class="uk-form-label uk-text-right" for="company">Company</label>
                        <div class="uk-form-controls">
                            <input class="uk-input uk-form-blank" id="company" type="text" name="company"
                                v-model="company" />
                        </div>
                        <transition name="fade" mode="out-in">
                            <span v-show="errors.has('company')" class="error"><span
                                    uk-icon="icon: warning; ratio: 0.7"></span>
                                Required</span>
                        </transition>
                    </div>
                    <div class="uk-margin uk-flex uk-flex-center uk-position-relative uk-flex-column input-container"
                        style="flex-direction: column">
                        <h3 class="uk-form-label  uk-form-width-small uk-width-1-1" style="margin-bottom: 10px;">
                            Counties:
                        </h3>

                        <div class="uk-grid-small uk-child-width-auto uk-grid">
                            <label class="checkbox"><input class="uk-checkbox" type="checkbox" value="1" v-model="counties"
                                    v-validate="'required'" name="counties" />
                                Broome</label>
                            <label class="checkbox"><input class="uk-checkbox" type="checkbox" value="2"
                                    v-model="counties" />
                                Chenango</label>
                            <label class="checkbox"><input class="uk-checkbox" type="checkbox" value="7"
                                    v-model="counties" />
                                Cortland</label>
                            <label class="checkbox"><input class="uk-checkbox" type="checkbox" value="5"
                                    v-model="counties" />
                                Delaware</label>
                            <label class="checkbox"><input class="uk-checkbox" type="checkbox" value="6"
                                    v-model="counties" />
                                Otsego</label>
                            <label class="checkbox"><input class="uk-checkbox" type="checkbox" value="8"
                                    v-model="counties" />
                                Schoharie</label>
                            <label class="checkbox"><input class="uk-checkbox" type="checkbox" value="4"
                                    v-model="counties" />
                                Tioga</label>
                            <label class="checkbox"><input class="uk-checkbox" type="checkbox" value="3"
                                    v-model="counties" />
                                Tompkins</label>
                            <label class="checkbox"><input class="uk-checkbox" type="checkbox" value="9"
                                    v-model="counties" />
                                +Beyond ST8</label>
                            <transition name="fade" mode="out-in">
                                <span v-show="errors.has('counties')" class="error"><span
                                        uk-icon="icon: warning; ratio: 0.7"></span>
                                    Required</span>
                            </transition>
                        </div>
                    </div>
                    <button @click.prevent="submitUser()" class="uk-button uk-default">
                        SIGN UP!
                    </button>
                </form>
            </div>
        </transition>
    </div>
</template>

<script>
import axios from "axios";
import { Validator } from "vee-validate";

export default {
    data() {
        return {
            first_name: "",
            last_name: "",
            email: "",
            password: "",
            company: "",
            county: "",
            counties: [],
            loading: false,
            response_box: false
        };
    },
    created() {
        const isUnique = value => {
            return axios
                .get("https://manage.so-tier.com/users?filter[email]=" + value)
                .then(res => {
                    var okay;
                    if (res.data.data.length > 0) {
                        okay = false;
                        this.$toast.error(
                            "This email is already registered.",
                            "Uh oh!",
                            this.$parent.toastOptions.error
                        );
                    } else {
                        okay = true;
                    }
                    return {
                        valid: okay,
                        data: {
                            message: "Email is already registered."
                        }
                    };
                });
        };

        Validator.extend("unique", {
            validate: isUnique,
            getMessage: (field, params, data) => {
                return data.message;
            }
        });
    },
    methods: {
        submitUser() {
            var app = this;
            // admin token fbGbN3TxCZOiGxYLwgww9biPagUSdZ6o  admin role 60132db8-8b96-4646-aeab-9475c97802fb
            this.$validator.validateAll().then(result => {
                if (result) {
                    app.loading = true;
                    axios({
                        method: "post",
                        headers: {
                            Authorization: `Bearer eEuoTkkK9DrPWVwFuztFlOlpoRe4rIm-`
                        },
                        url: apiUrl + "/users",
                        data: {
                            first_name: app.first_name,
                            last_name: app.last_name,
                            email: app.email,
                            password: app.password,
                            company: app.company,
                            status: "active",
                            role: "e9d6d06d-038a-413f-924d-251bde012198"
                        }
                    })
                        .then(function (response) {
                            console.log(response);
                            app.addCounties(response.data.data.id);
                        })
                        .catch(function (error) {
                            console.log(error);
                        });
                } else {
                    app.$toast.error(
                        "You need to complete the form properly.",
                        "Uh oh!",
                        app.$parent.toastOptions.error
                    );
                }
            });
        },
        addCounties(id) {
            let app = this;
            app.counties.forEach(function (e) {
                axios({
                    method: "post",
                    headers: {
                        Authorization: `Bearer eEuoTkkK9DrPWVwFuztFlOlpoRe4rIm-`
                    },
                    url: apiUrl + "/items/junction_directus_users_counties",
                    data: {
                        directus_users_id: id,
                        counties_id: e
                    }
                }).catch(function (error) {
                    console.log(error);
                });
            });
            console.log("DONE!");
            app.sendEmail();
            // app.loading = false;
            // app.response_box = true;
        },
        sendEmail() {
            let app = this;
            axios({
                method: "post",
                url:
                    "https://admin.steny.org/email/portalConfirmation.php?first_name=" +
                    app.first_name +
                    "&email=" +
                    app.email
            })
                .then(function (response) {
                    console.log(response);
                    app.loading = false;
                    app.response_box = true;
                })
                .catch(function (error) {
                    console.log(error);
                });
        }
    }
};
</script>
<style >
.checkbox {
    width: 33.3333%;
    text-transform: uppercase;
    font-size: 12px;
    font-weight: bold;

    label {
        text-transform: uppercase;
    }
}
</style>
