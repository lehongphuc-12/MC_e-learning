using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;

namespace MC_BE.Features.Chat.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/chat/ice-servers")]
public class IceServersController(
    IConfiguration configuration
) : ControllerBase
{
    [HttpGet]
    [ResponseCache(
        NoStore = true,
        Location = ResponseCacheLocation.None
    )]
    public IActionResult Get()
    {
        var servers = new List<object>
        {
            new
            {
                urls = new[]
                {
                    "stun:stun.l.google.com:19302",
                    "stun:stun1.l.google.com:19302"
                }
            }
        };

        var secret = configuration["Turn:SharedSecret"];
        var urls = configuration["Turn:Urls"];

        if (!string.IsNullOrWhiteSpace(secret) &&
            !string.IsNullOrWhiteSpace(urls))
        {
            var username =
                $"{DateTimeOffset.UtcNow.AddHours(24).ToUnixTimeSeconds()}:{Guid.NewGuid():N}";

            using var hmac = new HMACSHA1(
                Encoding.UTF8.GetBytes(secret)
            );

            var credential = Convert.ToBase64String(
                hmac.ComputeHash(
                    Encoding.UTF8.GetBytes(username)
                )
            );

            servers.Add(new
            {
                urls = urls.Split(
                    ',',
                    StringSplitOptions.TrimEntries |
                    StringSplitOptions.RemoveEmptyEntries
                ),
                username,
                credential
            });
        }

        return Ok(servers);
    }
}